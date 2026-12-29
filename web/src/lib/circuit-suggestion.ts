import 'server-only'
import { unstable_cache } from 'next/cache'
import { getCatalog } from '@/lib/content'
import { circuitFromPrice } from '@/lib/promo-pricing'
import { BUDGET_CODES, DEFAULT_CIRCUIT_INTERESTS, INTEREST_CODES, rankCircuits, type RankedCircuit } from '@/lib/trip-preferences'

export type CircuitSuggestion = RankedCircuit & { price: { total: number; currency: string; days: number } | null }

/** Prix « dès » d'un circuit, gardé une heure. Prix inconnu : erreur, pour ne pas garder l'absence de prix en mémoire. */
const cachedPrice = unstable_cache(
  async (slug: string) => {
    const price = await circuitFromPrice(slug)
    if (!price) throw new Error('Prix indisponible')
    return { total: price.total, currency: price.currency, days: price.days, capacity: price.capacity }
  },
  ['circuit-suggestion-price'],
  { revalidate: 3600 },
)

/** Prix trop long à venir : le circuit est proposé sans prix plutôt que de faire attendre. */
const priceOrNull = (slug: string) =>
  Promise.race([cachedPrice(slug).catch(() => null), new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000))])

/** Circuits proches des envies cochées (demande de devis). Les circuits « Bientôt » ne sont pas proposés. */
export async function suggestCircuits(input: { interests: string[]; budget?: string; travellers?: number }): Promise<CircuitSuggestion[]> {
  const interests = Array.isArray(input?.interests) ? INTEREST_CODES.filter((code) => input.interests.includes(code)) : []
  if (!interests.length) return []
  const budget = BUDGET_CODES.find((code) => code === input.budget)
  const travellers = Math.min(50, Math.max(1, Math.trunc(Number(input.travellers)) || 1))

  const { circuits } = await getCatalog()
  const ready = Object.values(circuits).filter((c) => !c.comingSoon)
  const prices = new Map(await Promise.all(ready.map(async (c) => [c.slug, await priceOrNull(c.slug)] as const)))
  const ranked = rankCircuits(
    ready.map((c) => {
      const price = prices.get(c.slug)
      return {
        slug: c.slug,
        interests: c.interests.length ? c.interests : DEFAULT_CIRCUIT_INTERESTS[c.slug] ?? [],
        order: c.order ?? 99,
        // Au-delà des places du véhicule, il en faut plusieurs
        pricePerPerson: price?.currency === 'EUR' ? (price.total * Math.ceil(travellers / Math.max(1, price.capacity))) / travellers : null,
      }
    }),
    interests,
    budget,
  )
  return ranked.map((r) => {
    const price = prices.get(r.slug)
    return { ...r, price: price ? { total: price.total, currency: price.currency, days: price.days } : null }
  })
}
