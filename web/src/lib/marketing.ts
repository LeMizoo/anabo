import { sanityClient } from '@/lib/sanity'
import { prisma } from '@/lib/prisma'
import type { Locale } from '@/lib/i18n'

/** Réduction autorisée pour une promotion (règle commerciale ANABO). */
export const PROMOTION_MIN_PERCENT = 1
export const PROMOTION_MAX_PERCENT = 12
/** Réduction appliquée : une ancienne valeur au-dessus du plafond est ramenée à 12 %. */
export const effectivePromotionPercent = (percent: number) => Math.min(PROMOTION_MAX_PERCENT, percent)

type LocalizedPromotion = { title?: string; teaser?: string; description?: string; conditions?: string; ctaLabel?: string }

export type SanityPromotion = {
  _id: string
  internalName?: string
  kind?: 'special' | 'discount' | 'package' | 'seasonal'
  showPercent?: boolean
  image?: { asset?: { url?: string }; alt?: string; hotspot?: { x: number; y: number } }
  circuits?: string[]
  startDate?: string
  endDate?: string
  travelStart?: string
  travelEnd?: string
  sortOrder?: number
  fr?: LocalizedPromotion
  en?: LocalizedPromotion
  it?: LocalizedPromotion
}

export type ActivePromotion = {
  id: string
  kind: SanityPromotion['kind']
  title: string
  teaser?: string
  description?: string
  conditions?: string
  ctaLabel?: string
  imageUrl?: string
  imageAlt?: string
  objectPosition?: string
  circuits: string[]
  percent: number
  /** Pourcentage annoncé sur le site ? Sinon « Tarif spécial ». */
  showPercent: boolean
  endDate?: string
  travelStart?: string
  travelEnd?: string
  specialRates: Record<string, number>
  showSpecialPrice: boolean
}

export const promotionsQuery = `
  *[_type == "promotion" && !(_id in path("drafts.**"))] | order(sortOrder asc, _createdAt desc) {
    _id, internalName, kind, showPercent, circuits, startDate, endDate, travelStart, travelEnd, sortOrder,
    image{ asset->{url}, alt, hotspot },
    fr, en, it
  }
`

export type CircuitOfYear = {
  enabled?: boolean
  year?: number
  circuitSlug?: string
  fr?: { tagline?: string; highlights?: string[]; ctaLabel?: string }
  en?: { tagline?: string; highlights?: string[]; ctaLabel?: string }
  it?: { tagline?: string; highlights?: string[]; ctaLabel?: string }
}

export type CardSlideshowSettings = { enabled?: boolean; showArrows?: boolean; showDots?: boolean; interval?: number; maxPhotos?: number }

export const marketingSettingsQuery = `
  *[_type == "siteSettings"][0]{ circuitOfYear, cardSlideshow }
`

const todayIso = () => new Date().toISOString().slice(0, 10)

export type PromotionRateSettings = {
  percent: number
  active: boolean
  /** Tarifs promotionnels par jour et par véhicule (code → euros) */
  specialRates: Record<string, number>
  showSpecialPrice: boolean
}

export function parseSpecialRates(value: unknown): Record<string, number> {
  if (typeof value !== 'string' || !value.trim()) return {}
  try {
    const parsed = JSON.parse(value) as Record<string, unknown>
    return Object.fromEntries(
      Object.entries(parsed).filter(([code, rate]) => /^[a-z0-9_-]{1,120}$/i.test(code) && Number.isInteger(rate) && (rate as number) > 0 && (rate as number) < 100000),
    ) as Record<string, number>
  } catch {
    return {}
  }
}

/**
 * Réglages des promotions dans l’Admin. Si les colonnes de la migration 0018 manquent encore,
 * on relit seulement pourcentage et activation ; table absente (0017) = aucune promotion active.
 */
export async function getPromotionRates(): Promise<Map<string, PromotionRateSettings>> {
  try {
    const rows = await prisma.promotionRate.findMany()
    return new Map(rows.map((row) => [row.promotionId, { percent: row.percent, active: row.active, specialRates: parseSpecialRates(row.specialRates), showSpecialPrice: row.showSpecialPrice }]))
  } catch {
    try {
      const rows = await prisma.$queryRawUnsafe<{ promotionId: string; percent: number; active: number | boolean }[]>('SELECT `promotionId`, `percent`, `active` FROM `PromotionRate`')
      return new Map(rows.map((row) => [row.promotionId, { percent: Number(row.percent), active: Boolean(row.active), specialRates: {}, showSpecialPrice: false }]))
    } catch {
      return new Map()
    }
  }
}

/**
 * Interrupteur général « Afficher les offres et promotions » (Sanity > Paramètres du site > Marketing).
 * Masqué par défaut depuis le 21/12/2026 : le site met en avant la qualité du service, pas la vente de circuits.
 */
export async function offersEnabled(): Promise<boolean> {
  return sanityClient
    .fetch<boolean | null>(`*[_type == "siteSettings"][0].showOffers`, {}, { next: { revalidate: 300, tags: ['sanity'] } })
    .then((value) => value === true)
    .catch(() => false)
}

/** Promotions affichées sur le site : offres activées dans Sanity, publiées, actives dans l’Admin (1 à 12 %), dans leurs dates. */
export async function getActivePromotions(locale: Locale, options: { circuitSlug?: string } = {}): Promise<ActivePromotion[]> {
  if (!(await offersEnabled())) return []
  const [promotions, rates] = await Promise.all([
    sanityClient.fetch<SanityPromotion[]>(promotionsQuery, {}, { next: { revalidate: 300 } }).catch(() => []),
    getPromotionRates(),
  ])
  const today = todayIso()
  return promotions.flatMap((promotion) => {
    const rate = rates.get(promotion._id)
    if (!rate?.active || rate.percent < PROMOTION_MIN_PERCENT) return []
    if (promotion.startDate && promotion.startDate > today) return []
    if (promotion.endDate && promotion.endDate < today) return []
    const circuits = promotion.circuits || []
    if (options.circuitSlug && circuits.length > 0 && !circuits.includes(options.circuitSlug)) return []
    const text = promotion[locale] || promotion.fr || {}
    const fallback = promotion.fr || {}
    const title = text.title || fallback.title || promotion.internalName
    if (!title) return []
    const hotspot = promotion.image?.hotspot
    return [{
      id: promotion._id,
      kind: promotion.kind,
      title,
      teaser: text.teaser || fallback.teaser,
      description: text.description || fallback.description,
      conditions: text.conditions || fallback.conditions,
      ctaLabel: text.ctaLabel,
      imageUrl: promotion.image?.asset?.url,
      imageAlt: promotion.image?.alt,
      objectPosition: hotspot ? `${Math.round(hotspot.x * 100)}% ${Math.round(hotspot.y * 100)}%` : undefined,
      circuits,
      percent: effectivePromotionPercent(rate.percent),
      showPercent: promotion.showPercent === true,
      endDate: promotion.endDate,
      travelStart: promotion.travelStart,
      travelEnd: promotion.travelEnd,
      specialRates: rate.specialRates,
      showSpecialPrice: rate.showSpecialPrice,
    }]
  })
}

/** Meilleure réduction active pour un circuit (pour le badge des cartes). */
export function bestPromotionFor(promotions: ActivePromotion[], circuitSlug: string) {
  return promotions
    .filter((promotion) => promotion.circuits.length === 0 || promotion.circuits.includes(circuitSlug))
    .sort((a, b) => b.percent - a.percent)[0]
}

export async function getMarketingSettings(): Promise<{ circuitOfYear?: CircuitOfYear; cardSlideshow?: CardSlideshowSettings }> {
  return sanityClient
    .fetch<{ circuitOfYear?: CircuitOfYear; cardSlideshow?: CardSlideshowSettings } | null>(marketingSettingsQuery, {}, { next: { revalidate: 300 } })
    .then((value) => value || {})
    .catch(() => ({}))
}

/** Libellé court de l’avantage : « −15 % » si le pourcentage est annoncé, sinon le libellé « Tarif spécial » (Textes du site, promotions.specialRate). */
export function promotionBadge(promotion: Pick<ActivePromotion, 'percent' | 'showPercent'>, specialRateLabel: string) {
  if (promotion.showPercent) return `−${promotion.percent} %`
  return specialRateLabel
}
