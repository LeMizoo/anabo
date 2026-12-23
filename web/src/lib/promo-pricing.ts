import { unstable_cache } from 'next/cache'
import { toPublicBreakdown, type PublicPriceBreakdown } from '@/lib/price-breakdown'
import type { Locale } from '@/lib/i18n'
import { prisma } from '@/lib/prisma'
import { calculateTripVehiclePrice, type TripVehiclePriceSnapshot } from '@/lib/trip-pricing'
import { getActivePromotions, type ActivePromotion } from '@/lib/marketing'

/**
 * Tarif spécial d’une promotion.
 * - Si un tarif promotionnel par jour est défini pour le véhicule (Admin > Promotions), il remplace
 *   le prix journalier du véhicule (voyage + retour à vide) ; l’indemnité du chauffeur ne change pas.
 * - Sinon, le pourcentage interne (1 à 12 %) est appliqué au montant total.
 */
export type AppliedPromotion = {
  id: string
  title: string
  normalTotal: number
  specialTotal: number
  basis: 'rate' | 'percent'
  /** Départ dans la période éligible : true / false ; null si pas encore de date */
  eligible: boolean | null
  travelStart?: string
  travelEnd?: string
}

export function specialTotalFor(snapshot: TripVehiclePriceSnapshot, promotion: Pick<ActivePromotion, 'percent' | 'specialRates'>): { total: number; basis: 'rate' | 'percent' } {
  const rate = promotion.specialRates[snapshot.vehicleCode]
  if (Number.isInteger(rate) && rate > 0 && rate < snapshot.pricePerDay) {
    const vehicleDays = snapshot.days + snapshot.emptyReturn.returnDays
    // Le carburant (B) n'est jamais remisé : il est ajouté tel quel
    const total = vehicleDays * rate * snapshot.vehicleCount + snapshot.driverCost + snapshot.emptyReturn.driverCost + (snapshot.fuelCost ?? 0)
    return { total, basis: 'rate' }
  }
  const fuel = snapshot.fuelCost ?? 0
  const rental = snapshot.total - fuel
  return { total: rental - Math.round((rental * promotion.percent) / 100) + fuel, basis: 'percent' }
}

/** Promotion applicable : tous les circuits choisis sont couverts (ou offre valable pour tous les circuits). */
export function promotionForCircuits(promotions: ActivePromotion[], circuitSlugs: string[]): ActivePromotion | undefined {
  const slugs = circuitSlugs.filter(Boolean)
  if (slugs.length === 0) return undefined
  return promotions
    .filter((promotion) => promotion.circuits.length === 0 || slugs.every((slug) => promotion.circuits.includes(slug)))
    .sort((a, b) => b.percent - a.percent)[0]
}

export function departureEligible(promotion: Pick<ActivePromotion, 'travelStart' | 'travelEnd'>, startDate?: string | null): boolean | null {
  if (!startDate || !/^\d{4}-\d{2}-\d{2}/.test(startDate)) return null
  const day = startDate.slice(0, 10)
  if (promotion.travelStart && day < promotion.travelStart) return false
  if (promotion.travelEnd && day > promotion.travelEnd) return false
  return true
}

/** Promotion appliquée à une estimation (formulaire public et enregistrement de la demande). */
export async function applyPromotionToEstimate(
  snapshot: TripVehiclePriceSnapshot,
  input: { circuitSlugs: string[]; startDate?: string | null; locale?: Locale },
): Promise<AppliedPromotion | null> {
  const promotions = await getActivePromotions(input.locale || 'fr')
  const promotion = promotionForCircuits(promotions, input.circuitSlugs)
  if (!promotion) return null
  const special = specialTotalFor(snapshot, promotion)
  if (special.total >= snapshot.total) return null
  return {
    id: promotion.id,
    title: promotion.title,
    normalTotal: snapshot.total,
    specialTotal: special.total,
    basis: special.basis,
    eligible: departureEligible(promotion, input.startDate),
    travelStart: promotion.travelStart,
    travelEnd: promotion.travelEnd,
  }
}

/** « Tarif spécial dès X € » : durée du programme la plus courte et véhicule le moins cher. */
export async function fromSpecialPrice(promotion: Pick<ActivePromotion, 'percent' | 'specialRates'>, circuitSlug: string): Promise<{ normal: number; special: number; days: number; vehicleName: string; currency: string } | null> {
  try {
    const [durations, vehicle] = await Promise.all([
      prisma.circuitDuration.findMany({ where: { circuitSlug }, select: { minDays: true } }),
      prisma.vehicleType.findFirst({ where: { active: true, pricePerDay: { gt: 0 } }, orderBy: { pricePerDay: 'asc' }, select: { code: true } }),
    ])
    const days = durations.length ? Math.min(...durations.map((d) => d.minDays)) : 0
    if (!days || !vehicle) return null
    const snapshot = await calculateTripVehiclePrice({ vehicleCode: vehicle.code, days, vehicleCount: 1, circuitSlug, circuitSlugs: [circuitSlug] })
    if (!snapshot) return null
    const special = specialTotalFor(snapshot, promotion)
    if (special.total >= snapshot.total) return null
    return { normal: snapshot.total, special: special.total, days, vehicleName: snapshot.vehicleName, currency: snapshot.currency }
  } catch {
    return null
  }
}

/**
 * Prix « à partir de » d'un circuit (fiche claire) : durée de programme la plus courte, véhicule actif le moins cher,
 * un véhicule, sans promotion. Même calcul que la demande de devis. null si la durée ou les tarifs manquent.
 */
export async function circuitFromPrice(circuitSlug: string): Promise<{ total: number; days: number; vehicleName: string; capacity: number; currency: string; fuelIncluded: boolean; breakdown: PublicPriceBreakdown } | null> {
  try {
    const [durations, vehicle] = await Promise.all([
      prisma.circuitDuration.findMany({ where: { circuitSlug }, select: { minDays: true } }),
      prisma.vehicleType.findFirst({ where: { active: true, pricePerDay: { gt: 0 } }, orderBy: { pricePerDay: 'asc' }, select: { code: true } }),
    ])
    const days = durations.length ? Math.min(...durations.map((d) => d.minDays)) : 0
    if (!days || !vehicle) return null
    const snapshot = await calculateTripVehiclePrice({ vehicleCode: vehicle.code, days, vehicleCount: 1, circuitSlug, circuitSlugs: [circuitSlug] })
    if (!snapshot) return null
    return { total: snapshot.total, days, vehicleName: snapshot.vehicleName, capacity: snapshot.capacity, currency: snapshot.currency, fuelIncluded: snapshot.fuelIncluded === true, breakdown: toPublicBreakdown(snapshot) }
  } catch {
    return null
  }
}

/**
 * Prix « dès » du site : le plus petit prix « à partir de » des circuits donnés (durée minimale, véhicule le moins cher,
 * carburant compris). Affiché à côté de chaque bouton « Réserver mon voyage » (QuoteRow). Mis en cache une heure.
 */
export const siteFromPrice = unstable_cache(
  async (slugs: string[]): Promise<{ total: number; currency: string } | null> => {
    const prices = await Promise.all(slugs.map((slug) => circuitFromPrice(slug)))
    const best = prices.filter((p): p is NonNullable<typeof p> => !!p && p.total > 0).sort((a, b) => a.total - b.total)[0]
    return best ? { total: best.total, currency: best.currency } : null
  },
  ['site-from-price'],
  { revalidate: 3600 },
)
