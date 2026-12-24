'use server'

import {
  calculateTripVehiclePrice,
  comingSoonCircuitsWithoutEmptyReturn,
  getPublicVehicleTypes,
  getVehicleShippingContext,
  type PublicFuelEstimate,
} from '@/lib/trip-pricing'
import { getPaymentSettings } from '@/lib/payment-settings'
import { isNosyBeOption, type NosyBeOption, type VehicleShippingContext } from '@/lib/nosy-be-option'
import { applyPromotionToEstimate } from '@/lib/promo-pricing'
import { locales, type Locale } from '@/lib/i18n'
import { toPublicBreakdown, type PublicPriceBreakdown } from '@/lib/price-breakdown'

type CalculateTripVehiclePriceInput = {
  vehicleCode: string
  days: number
  vehicleCount: number
  destination?: string | null
  circuitSlug?: string | null
  circuitSlugs?: string[] | null
  circuitTitle?: string | null
  regions?: string[] | null
  nosyBeOption?: NosyBeOption | null
  /** Date de départ (AAAA-MM-JJ) : éligibilité au tarif spécial d’une promotion */
  startDate?: string | null
  locale?: string | null
}

/** Tarif spécial d’une promotion active pour ce voyage (sans détail interne). */
export type PublicPromotionEstimate = {
  title: string
  specialTotal: number
  eligible: boolean | null
  travelStart?: string
  travelEnd?: string
}

export type PublicTripVehicleEstimate = {
  total: number
  currency: string
  indicativeOnly: boolean
  days: number
  vehicleName: string
  /** Formule « véhicule embarqué » vers Nosy Be : frais de bac du véhicule en sus. */
  vehicleFerryNotIncluded: boolean
  /** Estimation indicative distincte du prix de location. */
  fuelEstimate: PublicFuelEstimate | null
  promotion: PublicPromotionEstimate | null
  /** Détail de chaque poste du montant (transparence totale : location, indemnité, retour à vide, carburant). */
  breakdown: PublicPriceBreakdown
}

/**
 * Action publique (appelable depuis le navigateur).
 * Renvoie l'estimation et son détail public (transparence totale, décision du 17/12/2026) :
 * prix par jour, indemnité, retour à vide et kilomètres du carburant. L'identifiant interne
 * et la capacité du véhicule restent côté serveur.
 */
/** Pas d'estimation automatique : un circuit « Bientôt » choisi n'a pas encore son retour à vide validé. */
export type TripEstimateOnRequest = { onRequest: 'coming-soon' }

export async function calculateTripVehiclePriceAction(
  input: CalculateTripVehiclePriceInput,
): Promise<PublicTripVehicleEstimate | TripEstimateOnRequest | null> {
  if (
    !input ||
    typeof input.vehicleCode !== 'string' ||
    input.vehicleCode.length > 120 ||
    !Number.isSafeInteger(input.days) ||
    input.days < 1 ||
    input.days > 365 ||
    !Number.isSafeInteger(input.vehicleCount) ||
    input.vehicleCount < 1 ||
    input.vehicleCount > 99
  ) {
    return null
  }

  const safeRegions = Array.isArray(input.regions)
    ? input.regions
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 20)
    : null
  const safeCircuitSlugs = Array.isArray(input.circuitSlugs)
    ? input.circuitSlugs
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim().slice(0, 191))
        .filter(Boolean)
        .slice(0, 20)
    : null

  const circuitSlug = typeof input.circuitSlug === 'string' ? input.circuitSlug.trim().slice(0, 191) || null : null
  const pending = await comingSoonCircuitsWithoutEmptyReturn([circuitSlug, ...(safeCircuitSlugs ?? []), ...(safeRegions ?? [])])
  if (pending.length) return { onRequest: 'coming-soon' }

  const result = await calculateTripVehiclePrice({
    vehicleCode: input.vehicleCode,
    days: input.days,
    vehicleCount: input.vehicleCount,
    destination:
      typeof input.destination === 'string'
        ? input.destination.trim().slice(0, 191) || null
        : null,
    circuitSlug:
      typeof input.circuitSlug === 'string'
        ? input.circuitSlug.trim().slice(0, 191) || null
        : null,
    circuitSlugs: safeCircuitSlugs,
    circuitTitle:
      typeof input.circuitTitle === 'string'
        ? input.circuitTitle.trim().slice(0, 191) || null
        : null,
    regions: safeRegions,
    nosyBeOption: isNosyBeOption(input.nosyBeOption) ? input.nosyBeOption : null,
  })

  if (!result) return null

  const promotionSlugs = safeCircuitSlugs?.length ? safeCircuitSlugs : typeof input.circuitSlug === 'string' && input.circuitSlug ? [input.circuitSlug.trim().slice(0, 191)] : []
  const locale = locales.includes(input.locale as Locale) ? (input.locale as Locale) : 'fr'
  const applied = await applyPromotionToEstimate(result, {
    circuitSlugs: promotionSlugs,
    startDate: typeof input.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ? input.startDate : null,
    locale,
  }).catch(() => null)

  return {
    total: result.total,
    currency: result.currency,
    indicativeOnly: result.indicativeOnly,
    days: result.days,
    vehicleName: result.vehicleName,
    vehicleFerryNotIncluded: !!result.emptyReturn.vehicleFerryNotIncluded,
    fuelEstimate: result.fuelEstimate
      ? {
          totalDistanceKm: result.fuelEstimate.totalDistanceKm,
          estimatedLitres: result.fuelEstimate.estimatedLitres,
          vehicleCount: result.fuelEstimate.vehicleCount,
          totalCostMGA: result.fuelEstimate.totalCostMGA,
          included: !!result.fuelIncluded,
        }
      : null,
    promotion: applied
      ? { title: applied.title, specialTotal: applied.specialTotal, eligible: applied.eligible, travelStart: applied.travelStart, travelEnd: applied.travelEnd }
      : null,
    breakdown: toPublicBreakdown(result),
  }
}

export type PublicVehicleOption = { code: string; name: string; capacity: number }

/** Véhicules actifs proposés dans les formulaires (sans aucun prix). */
export async function listPublicVehiclesAction(): Promise<PublicVehicleOption[]> {
  try {
    const vehicles = await getPublicVehicleTypes()
    return vehicles.map((v) => ({ code: v.code, name: v.name, capacity: v.capacity }))
  } catch {
    return []
  }
}

/** Informations publiques sur l'acompte (pourcentage et moyen de paiement). */
export async function getPublicDepositInfoAction(): Promise<{ percent: number; method: string }> {
  const s = await getPaymentSettings()
  return { percent: s.depositPercent, method: s.method }
}
/** Où proposer l'option « véhicule embarqué » (d'après les règles de retour à vide, sans aucun prix). */
export async function getVehicleShippingContextAction(): Promise<VehicleShippingContext> {
  try {
    return await getVehicleShippingContext()
  } catch {
    return { circuitSlugs: [], regionValues: [] }
  }
}
