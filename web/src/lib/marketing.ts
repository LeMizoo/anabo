import { sanityClient } from '@/lib/sanity'
import { prisma } from '@/lib/prisma'
import type { Locale } from '@/lib/i18n'

/** Réduction autorisée pour une promotion (règle commerciale ANABO). */
export const PROMOTION_MIN_PERCENT = 10
export const PROMOTION_MAX_PERCENT = 20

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
}

export const promotionsQuery = `
  *[_type == "promotion" && !(_id in path("drafts.**"))] | order(sortOrder asc, _createdAt desc) {
    _id, internalName, kind, showPercent, circuits, startDate, endDate, sortOrder,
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

/** Réductions réglées dans l’Admin ; table absente (migration 0017 non passée) = aucune promotion active. */
export async function getPromotionRates(): Promise<Map<string, { percent: number; active: boolean }>> {
  try {
    const rows = await prisma.promotionRate.findMany()
    return new Map(rows.map((row) => [row.promotionId, { percent: row.percent, active: row.active }]))
  } catch {
    return new Map()
  }
}

/** Promotions affichées sur le site : publiées dans Sanity, actives dans l’Admin (10–20 %), dans leurs dates. */
export async function getActivePromotions(locale: Locale, options: { circuitSlug?: string } = {}): Promise<ActivePromotion[]> {
  const [promotions, rates] = await Promise.all([
    sanityClient.fetch<SanityPromotion[]>(promotionsQuery, {}, { next: { revalidate: 300 } }).catch(() => []),
    getPromotionRates(),
  ])
  const today = todayIso()
  return promotions.flatMap((promotion) => {
    const rate = rates.get(promotion._id)
    if (!rate?.active || rate.percent < PROMOTION_MIN_PERCENT || rate.percent > PROMOTION_MAX_PERCENT) return []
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
      percent: rate.percent,
      showPercent: promotion.showPercent === true,
      endDate: promotion.endDate,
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

/** Libellé court de l’avantage : « −15 % » si le pourcentage est annoncé, sinon « Tarif spécial ». */
export function promotionBadge(promotion: Pick<ActivePromotion, 'percent' | 'showPercent'>, locale: Locale) {
  if (promotion.showPercent) return `−${promotion.percent} %`
  return { fr: 'Tarif spécial', en: 'Special rate', it: 'Tariffa speciale' }[locale]
}
