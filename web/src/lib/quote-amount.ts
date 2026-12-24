import { calculateTripVehiclePrice, comingSoonCircuitsWithoutEmptyReturn, parseVehicleEstimateSnapshot, type TripVehiclePriceSnapshot, type VehicleEstimateSnapshot } from '@/lib/trip-pricing'
import { applyPromotionToEstimate } from '@/lib/promo-pricing'
import { prisma } from '@/lib/prisma'

/**
 * Montant calculé par la plateforme pour une demande (proposé, jamais enregistré sans validation).
 * Base : l'estimation faite au moment de la demande ; recalculée si la durée retenue, le véhicule
 * ou le nombre de véhicules ont changé depuis. Le tarif spécial d'une promotion s'applique quand le départ est éligible.
 */
export type CalculatedAmount = {
  total: number
  vehicle: number
  driver: number
  /** (B) carburant compris dans le total ; 0 si non calculable */
  fuel: number
  /** Détail du carburant : litres, distance et montant en ariary ; null si la distance du circuit est inconnue */
  fuelDetail: { litres: number; distanceKm: number; costMGA: number; mgaPerEur: number | null; circuitKm?: number; returnKm?: number; localKm?: number } | null
  /** Raison pour laquelle le carburant n'est pas compris : distance inconnue ou taux de change non réglé */
  fuelMissing: 'distance' | 'rate' | null
  currency: string
  days: number
  vehicleName: string
  emptyReturnDays: number
  /** Promotion appliquée (départ éligible) */
  promotion: { title: string; normalTotal: number } | null
  /** true : recalculé avec les données actuelles de la fiche ; false : estimation de la demande */
  recalculated: boolean
  basis: string
}

type QuoteForAmount = {
  estimateDetails: string | null
  vehicleCode: string | null
  vehicleCount: number
  circuitSlug: string | null
  circuitTitle: string | null
  startDate: Date | null
  endDate: Date | null
  acceptedStartDate?: Date | null
  acceptedEndDate?: Date | null
  selectedDurationDays: number | null
}

const DAY = 86_400_000

function parseSnapshot(raw: string | null): VehicleEstimateSnapshot | null {
  if (!raw) return null
  try {
    return parseVehicleEstimateSnapshot(JSON.parse(raw))
  } catch {
    return null
  }
}

/** Durée actuelle du voyage : durée retenue, sinon dates, sinon estimation de la demande. */
function currentDays(q: QuoteForAmount, snapshot: VehicleEstimateSnapshot | null) {
  if (q.selectedDurationDays && q.selectedDurationDays > 0) return q.selectedDurationDays
  const start = q.acceptedStartDate || q.startDate
  const end = q.acceptedEndDate || q.endDate
  if (start && end && end >= start) return Math.round((end.getTime() - start.getTime()) / DAY) + 1
  return snapshot?.days ?? null
}

/** Location (voyage + retour à vide) et indemnité (voyage + retour à vide) d'une estimation. */
function split(e: TripVehiclePriceSnapshot) {
  const vehicle = Math.round(e.vehicleCost + (e.emptyReturn?.vehicleCost ?? 0))
  const driver = Math.round(e.driverCost + (e.emptyReturn?.driverCost ?? 0))
  return { vehicle, driver }
}

/** Taux fixe du super-admin (Gestion du parc) : 1 € = mgaPerEur Ar. */
async function currentMgaPerEur(): Promise<number | null> {
  const settings = await prisma.fuelPricingSettings.findUnique({ where: { id: 'default' }, select: { mgaPerEur: true } }).catch(() => null)
  return settings?.mgaPerEur && settings.mgaPerEur > 0 ? settings.mgaPerEur : null
}

export async function calculateQuoteAmount(q: QuoteForAmount): Promise<CalculatedAmount | null> {
  // Circuit « Bientôt » sans retour à vide validé : aucun montant proposé, même l'estimation de la demande
  // (faite sans retour à vide, donc trop basse). Le montant se saisit à la main.
  if ((await comingSoonCircuitsWithoutEmptyReturn([q.circuitSlug])).length) return null
  const snapshot = parseSnapshot(q.estimateDetails)
  const days = currentDays(q, snapshot)
  const vehicleCode = q.vehicleCode || snapshot?.vehicleCode || null
  if (!vehicleCode || !days) return null

  const vehicleCount = q.vehicleCount || snapshot?.vehicleCount || 1
  const unchanged = !!snapshot && snapshot.days === days && snapshot.vehicleCode === vehicleCode && snapshot.vehicleCount === vehicleCount

  let estimate: TripVehiclePriceSnapshot | null = unchanged ? snapshot : null
  if (!estimate) {
    estimate = await calculateTripVehiclePrice({
      vehicleCode,
      days,
      vehicleCount,
      circuitSlug: q.circuitSlug,
      circuitTitle: q.circuitTitle,
      // Même retour à vide que la demande (circuits combinés compris)
      regions: snapshot?.emptyReturn?.matchedSlug ? [snapshot.emptyReturn.matchedSlug] : null,
      nosyBeOption: snapshot?.emptyReturn?.nosyBeOption ?? null,
    }).catch(() => null)
  }
  if (!estimate) return null

  // (A) location + indemnité, sans carburant
  const rentalTotal = estimate.total - (estimate.fuelCost ?? 0)

  // (B) carburant : ne dépend pas de la durée ; repris de la demande si le recalcul ne peut pas l'estimer
  const fuelSource = estimate.fuelEstimate ?? snapshot?.fuelEstimate ?? null
  const fuelScale = fuelSource && fuelSource.vehicleCount > 0 ? vehicleCount / fuelSource.vehicleCount : 1
  const mgaPerEur = await currentMgaPerEur()
  const fuelMGA = fuelSource ? Math.round(fuelSource.totalCostMGA * fuelScale) : null
  const fuel = fuelMGA !== null && mgaPerEur && estimate.currency === 'EUR' ? Math.round(fuelMGA / mgaPerEur) : 0
  const fuelDetail = fuelSource && fuelMGA !== null
    ? { litres: Math.round(fuelSource.estimatedLitres * fuelScale * 10) / 10, distanceKm: fuelSource.totalDistanceKm, costMGA: fuelMGA, mgaPerEur, circuitKm: fuelSource.circuitDistanceKm, returnKm: fuelSource.emptyReturnDistanceKm, localKm: fuelSource.localDistanceKm }
    : null
  const fuelMissing: CalculatedAmount['fuelMissing'] = fuel > 0 ? null : fuelSource ? 'rate' : 'distance'

  // Tarif spécial : départ éligible seulement ; la remise porte sur la location, jamais sur le carburant
  const start = q.acceptedStartDate || q.startDate
  let promotion: CalculatedAmount['promotion'] = null
  let rental = rentalTotal
  const stored = unchanged && snapshot?.promotion ? snapshot.promotion : null
  const applied = stored
    ? { ...stored, specialTotal: stored.specialTotal - (snapshot?.fuelCost ?? 0) }
    : await applyPromotionToEstimate({ ...estimate, fuelCost: 0, total: rentalTotal }, { circuitSlugs: q.circuitSlug ? [q.circuitSlug] : [], startDate: start ? start.toISOString().slice(0, 10) : null }).catch(() => null)
  if (applied && applied.eligible === true && applied.specialTotal < rentalTotal) {
    promotion = { title: applied.title, normalTotal: rentalTotal + fuel }
    rental = applied.specialTotal
  }
  const total = rental + fuel

  const parts = split(estimate)
  // Avec un tarif spécial, l'indemnité du chauffeur reste entière : la réduction porte sur la location
  const driver = Math.min(parts.driver, rental)
  const vehicle = Math.max(0, rental - driver)
  const emptyReturnDays = estimate.emptyReturn?.returnDays ?? 0
  return {
    total,
    vehicle,
    driver,
    fuel,
    fuelDetail,
    fuelMissing,
    currency: estimate.currency,
    days,
    vehicleName: estimate.vehicleName,
    emptyReturnDays,
    promotion,
    recalculated: !unchanged,
    basis: `${days} j × ${vehicleCount} ${estimate.vehicleName}${emptyReturnDays ? ` + ${emptyReturnDays} j de retour à vide` : ''}${fuel ? ` + carburant` : ''}${promotion ? ` · tarif spécial « ${promotion.title} »` : ''}`,
  }
}
