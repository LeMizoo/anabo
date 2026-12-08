import { calculateTripVehiclePrice, parseVehicleEstimateSnapshot, type TripVehiclePriceSnapshot, type VehicleEstimateSnapshot } from '@/lib/trip-pricing'
import { applyPromotionToEstimate } from '@/lib/promo-pricing'

/**
 * Montant calculé par la plateforme pour une demande (proposé, jamais enregistré sans validation).
 * Base : l'estimation faite au moment de la demande ; recalculée si la durée retenue, le véhicule
 * ou le nombre de véhicules ont changé depuis. Le tarif spécial d'une promotion s'applique quand le départ est éligible.
 */
export type CalculatedAmount = {
  total: number
  vehicle: number
  driver: number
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

export async function calculateQuoteAmount(q: QuoteForAmount): Promise<CalculatedAmount | null> {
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

  // Tarif spécial : départ éligible seulement
  const start = q.acceptedStartDate || q.startDate
  let promotion: CalculatedAmount['promotion'] = null
  let total = estimate.total
  const applied = unchanged && snapshot?.promotion
    ? snapshot.promotion
    : await applyPromotionToEstimate(estimate, { circuitSlugs: q.circuitSlug ? [q.circuitSlug] : [], startDate: start ? start.toISOString().slice(0, 10) : null }).catch(() => null)
  if (applied && applied.eligible === true && applied.specialTotal < estimate.total) {
    promotion = { title: applied.title, normalTotal: estimate.total }
    total = applied.specialTotal
  }

  const parts = split(estimate)
  // Avec un tarif spécial, l'indemnité du chauffeur reste entière : la réduction porte sur la location
  const driver = Math.min(parts.driver, total)
  const vehicle = Math.max(0, total - driver)
  const emptyReturnDays = estimate.emptyReturn?.returnDays ?? 0
  return {
    total,
    vehicle,
    driver,
    currency: estimate.currency,
    days,
    vehicleName: estimate.vehicleName,
    emptyReturnDays,
    promotion,
    recalculated: !unchanged,
    basis: `${days} j × ${vehicleCount} ${estimate.vehicleName}${emptyReturnDays ? ` + ${emptyReturnDays} j de retour à vide` : ''}${promotion ? ` · tarif spécial « ${promotion.title} »` : ''}`,
  }
}
