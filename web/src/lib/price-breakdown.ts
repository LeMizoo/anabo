/**
 * Détail public du prix (transparence totale) : chaque poste du montant, tel que calculé
 * par calculateTripVehiclePrice. La somme des postes est égale au total.
 * Aucun import serveur : utilisable dans les composants client et serveur.
 */
import type { TripVehiclePriceSnapshot } from '@/lib/trip-pricing'

export type PublicPriceBreakdown = {
  days: number
  vehicleCount: number
  currency: string
  pricePerDay: number
  driverRatePerDay: number
  vehicleCost: number
  driverCost: number
  /** Retour à vide vers Antananarivo (véhicule + chauffeur) ; days = 0 si le voyage se termine à Antananarivo. */
  emptyReturn: { days: number; total: number; distanceKm: number | null }
  /** Carburant : kilomètres détaillés ; cost = montant compris dans le total (null s'il sera ajouté au devis). */
  fuel: {
    circuitKm: number
    returnKm: number
    localKm: number
    totalKm: number
    litres: number
    cost: number | null
    costMGA: number
  } | null
  total: number
}

export function toPublicBreakdown(s: TripVehiclePriceSnapshot): PublicPriceBreakdown {
  return {
    days: s.days,
    vehicleCount: s.vehicleCount,
    currency: s.currency,
    pricePerDay: s.pricePerDay,
    driverRatePerDay: s.driverRatePerDay,
    vehicleCost: s.vehicleCost,
    driverCost: s.driverCost,
    emptyReturn: { days: s.emptyReturn.returnDays, total: s.emptyReturn.total, distanceKm: s.emptyReturn.distanceKm },
    fuel: s.fuelEstimate
      ? {
          circuitKm: s.fuelEstimate.circuitDistanceKm,
          returnKm: s.fuelEstimate.emptyReturnDistanceKm,
          localKm: s.fuelEstimate.localDistanceKm,
          totalKm: s.fuelEstimate.totalDistanceKm,
          litres: s.fuelEstimate.estimatedLitres,
          cost: s.fuelIncluded ? (s.fuelCost ?? null) : null,
          costMGA: s.fuelEstimate.totalCostMGA,
        }
      : null,
    total: s.total,
  }
}

export type BreakdownLang = 'fr' | 'en' | 'it'

export const BREAKDOWN_COPY: Record<BreakdownLang, {
  title: string
  intro: string
  vehicle: (days: number, price: string) => string
  driver: (days: number, price: string) => string
  times: (n: number) => string
  emptyReturn: (days: number, km: string | null) => string
  noEmptyReturn: string
  emptyReturnHelp: string
  fuel: (total: string, litres: string) => string
  fuelParts: (circuit: string, ret: string | null, local: string) => string
  fuelLater: (mga: string) => string
  fuelUnknown: string
  total: string
  notIncluded: string
}> = {
  fr: {
    title: 'Détail du prix',
    intro: 'Rien de caché : voici exactement ce que comprend ce montant.',
    vehicle: (d, p) => `Location du véhicule : ${d} j × ${p}`,
    driver: (d, p) => `Indemnité du chauffeur-guide : ${d} j × ${p}`,
    times: (n) => ` × ${n} véhicules`,
    emptyReturn: (d, km) => `Retour à vide vers Antananarivo : ${d} j (véhicule + chauffeur)${km ? `, ${km}` : ''}`,
    noEmptyReturn: 'Retour à vide : aucun pour ce voyage',
    emptyReturnHelp: 'Quand le voyage se termine loin d’Antananarivo, le véhicule et le chauffeur doivent rentrer : ces jours de route sont comptés.',
    fuel: (t, l) => `Carburant : ${t} (environ ${l} L)`,
    fuelParts: (c, r, l) => `${c} de circuit${r ? ` + ${r} de retour à vide` : ''} + ${l} pour les déplacements pendant les visites`,
    fuelLater: (mga) => `≈ ${mga}, ajouté dans votre devis`,
    fuelUnknown: 'Carburant : calculé dans votre devis',
    total: 'Total',
    notIncluded: 'Non inclus : entrées des parcs et droits de visite, hébergements et repas.',
  },
  en: {
    title: 'Price breakdown',
    intro: 'Nothing hidden: here is exactly what this amount includes.',
    vehicle: (d, p) => `Vehicle rental: ${d} d × ${p}`,
    driver: (d, p) => `Driver-guide allowance: ${d} d × ${p}`,
    times: (n) => ` × ${n} vehicles`,
    emptyReturn: (d, km) => `Empty return to Antananarivo: ${d} d (vehicle + driver)${km ? `, ${km}` : ''}`,
    noEmptyReturn: 'Empty return: none for this trip',
    emptyReturnHelp: 'When the trip ends far from Antananarivo, the vehicle and driver have to drive back: these days on the road are counted.',
    fuel: (t, l) => `Fuel: ${t} (about ${l} L)`,
    fuelParts: (c, r, l) => `${c} of touring${r ? ` + ${r} of empty return` : ''} + ${l} for trips during visits`,
    fuelLater: (mga) => `≈ ${mga}, added in your quote`,
    fuelUnknown: 'Fuel: calculated in your quote',
    total: 'Total',
    notIncluded: 'Not included: park entrances and visit fees, accommodation and meals.',
  },
  it: {
    title: 'Dettaglio del prezzo',
    intro: 'Niente di nascosto: ecco esattamente cosa comprende questo importo.',
    vehicle: (d, p) => `Noleggio del veicolo: ${d} gg × ${p}`,
    driver: (d, p) => `Indennità dell’autista-guida: ${d} gg × ${p}`,
    times: (n) => ` × ${n} veicoli`,
    emptyReturn: (d, km) => `Rientro a vuoto verso Antananarivo: ${d} gg (veicolo + autista)${km ? `, ${km}` : ''}`,
    noEmptyReturn: 'Rientro a vuoto: nessuno per questo viaggio',
    emptyReturnHelp: 'Quando il viaggio termina lontano da Antananarivo, il veicolo e l’autista devono rientrare: questi giorni di strada sono conteggiati.',
    fuel: (t, l) => `Carburante: ${t} (circa ${l} L)`,
    fuelParts: (c, r, l) => `${c} di circuito${r ? ` + ${r} di rientro a vuoto` : ''} + ${l} per gli spostamenti durante le visite`,
    fuelLater: (mga) => `≈ ${mga}, aggiunto nel vostro preventivo`,
    fuelUnknown: 'Carburante: calcolato nel vostro preventivo',
    total: 'Totale',
    notIncluded: 'Non inclusi: ingressi ai parchi e diritti di visita, alloggi e pasti.',
  },
}

const INTL: Record<BreakdownLang, string> = { fr: 'fr-FR', en: 'en-GB', it: 'it-IT' }


export type BreakdownRow = { label: string; help?: string; amount: string }

type BreakdownTexts = (typeof BREAKDOWN_COPY)[BreakdownLang]

/**
 * Textes du détail : ceux du code, remplacés par ceux de Sanity (« Textes du site », section priceBreakdown)
 * quand le site les passe. Les e-mails et les PDF gardent les textes du code.
 */
export function breakdownTexts(lang: BreakdownLang, copy?: Record<string, string>): BreakdownTexts {
  const base = BREAKDOWN_COPY[lang]
  if (!copy) return base
  const has = (k: string) => typeof copy[k] === 'string' && copy[k].trim() !== ''
  const fill = (k: string, v: Record<string, string | number>) => copy[k].replace(/\{(\w+)\}/g, (m, n) => (n in v ? String(v[n]) : m))
  return {
    title: has('title') ? copy.title : base.title,
    intro: has('intro') ? copy.intro : base.intro,
    vehicle: (days, price) => (has('vehicle') ? fill('vehicle', { days, price }) : base.vehicle(days, price)),
    driver: (days, price) => (has('driver') ? fill('driver', { days, price }) : base.driver(days, price)),
    times: (n) => (has('times') ? fill('times', { n }) : base.times(n)),
    emptyReturn: (days, km) =>
      km ? (has('emptyReturnKm') ? fill('emptyReturnKm', { days, km }) : base.emptyReturn(days, km)) : has('emptyReturn') ? fill('emptyReturn', { days }) : base.emptyReturn(days, km),
    noEmptyReturn: has('noEmptyReturn') ? copy.noEmptyReturn : base.noEmptyReturn,
    emptyReturnHelp: has('emptyReturnHelp') ? copy.emptyReturnHelp : base.emptyReturnHelp,
    fuel: (total, litres) => (has('fuel') ? fill('fuel', { total, litres }) : base.fuel(total, litres)),
    fuelParts: (circuit, ret, local) =>
      ret ? (has('fuelPartsReturn') ? fill('fuelPartsReturn', { circuit, ret, local }) : base.fuelParts(circuit, ret, local)) : has('fuelParts') ? fill('fuelParts', { circuit, local }) : base.fuelParts(circuit, ret, local),
    fuelLater: (mga) => (has('fuelLater') ? fill('fuelLater', { mga }) : base.fuelLater(mga)),
    fuelUnknown: has('fuelUnknown') ? copy.fuelUnknown : base.fuelUnknown,
    total: has('total') ? copy.total : base.total,
    notIncluded: has('notIncluded') ? copy.notIncluded : base.notIncluded,
  }
}

/** Lignes du détail (mêmes textes sur le site et dans les e-mails). */
export function breakdownRows(b: PublicPriceBreakdown, locale: string, copy?: Record<string, string>): { lang: BreakdownLang; rows: BreakdownRow[]; total: string } {
  const lang: BreakdownLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = breakdownTexts(lang, copy)
  const money = (n: number, currency = b.currency) =>
    new Intl.NumberFormat(INTL[lang], { style: 'currency', currency, maximumFractionDigits: 0, useGrouping: 'always' }).format(n)
  const km = (n: number) => `${new Intl.NumberFormat(INTL[lang], { useGrouping: 'always' }).format(n)} km`
  const times = b.vehicleCount > 1 ? t.times(b.vehicleCount) : ''
  const rows: BreakdownRow[] = [
    { label: t.vehicle(b.days, money(b.pricePerDay)) + times, amount: money(b.vehicleCost) },
    { label: t.driver(b.days, money(b.driverRatePerDay)) + times, amount: money(b.driverCost) },
    b.emptyReturn.days > 0
      ? { label: t.emptyReturn(b.emptyReturn.days, b.emptyReturn.distanceKm ? km(b.emptyReturn.distanceKm) : null) + times, help: t.emptyReturnHelp, amount: money(b.emptyReturn.total) }
      : { label: t.noEmptyReturn, amount: money(0) },
    b.fuel
      ? {
          label: t.fuel(km(b.fuel.totalKm), new Intl.NumberFormat(INTL[lang], { maximumFractionDigits: 0, useGrouping: 'always' }).format(b.fuel.litres)),
          help: t.fuelParts(km(b.fuel.circuitKm), b.fuel.returnKm > 0 ? km(b.fuel.returnKm) : null, km(b.fuel.localKm)),
          amount: b.fuel.cost !== null ? money(b.fuel.cost) : t.fuelLater(money(b.fuel.costMGA, 'MGA')),
        }
      : { label: t.fuelUnknown, amount: '—' },
  ]
  return { lang, rows, total: money(b.total) }
}
