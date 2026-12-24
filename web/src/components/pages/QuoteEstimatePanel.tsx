'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Car, Fuel, Info, Loader2 } from 'lucide-react'
import {
  calculateTripVehiclePriceAction,
  getPublicDepositInfoAction,
  getVehicleShippingContextAction,
  listPublicVehiclesAction,
  type PublicVehicleOption,
  type TripEstimateOnRequest,
} from '@/lib/trip-pricing-actions'
import type { PublicFuelEstimate } from '@/lib/trip-pricing'
import type { PublicPriceBreakdown } from '@/lib/price-breakdown'
import { PriceBreakdown } from '@/components/pages/PriceBreakdown'
import { involvesNorth, NOSY_BE_DEFAULT_OPTION, type NosyBeOption, type VehicleShippingContext } from '@/lib/nosy-be-option'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'

export type QuoteEstimate = {
  totalMin: number
  totalMax: number
  depositMin: number
  depositMax: number
  depositPercent: number
  paymentMethod: string
  currency: string
  indicativeOnly: boolean
  days: number | null
  /** Montant affiché comme total : calculé sur les dates du client, sinon sur la durée du programme (durée minimale). */
  referenceTotal: number
  referenceDays: number | null
  /** Fourchette de durée du programme (saison et état des routes), quand le calcul ne repose pas sur des dates. */
  rangeDays: { min: number; max: number } | null
  vehicleName: string | null
  /** Nord et Nosy Be : formule retenue et frais de bac du véhicule en sus. */
  nosyBeOption: NosyBeOption | null
  vehicleFerryNotIncluded: boolean
  fuelEstimate: PublicFuelEstimate | null
  /** Tarif spécial d’une promotion active pour ce voyage */
  promotion?: { title: string; specialTotal: number; eligible: boolean | null; travelStart?: string; travelEnd?: string } | null
  /** Détail de chaque poste (montant affiché comme total) */
  breakdown?: PublicPriceBreakdown | null
}

type Props = {
  locale: string
  /** Nombre de jours si les dates sont connues ; sinon une fourchette indicative peut être passée. */
  days: number | null
  minDays?: number | null
  maxDays?: number | null
  /** Durée minimale du programme choisi : avertit si les dates du client sont plus courtes. */
  programMinDays?: number | null
  vehicleCode: string
  vehicleLabel?: string
  vehicleCount: number
  destination?: string | null
  circuitSlug?: string | null
  circuitSlugs?: string[] | null
  circuitTitle?: string | null
  /** Titre déjà affiché par la rubrique qui contient le panneau (fenêtre « Demande de devis »). */
  hideTitle?: boolean
  /** Affiche séparément le choix du véhicule et le montant (deux rubriques de la demande de devis). */
  renderSplitAction?: (vehiclePart: ReactNode, amountPart: ReactNode) => ReactNode
  /** Nombre de véhicules proposés (0 si la liste est indisponible) : la demande de devis n'exige alors pas de véhicule. */
  onVehiclesLoadedAction?: (count: number) => void
  /** Nombre de voyageurs : nombre de véhicules ajusté à la capacité, véhicule plus grand proposé. */
  travellers?: number | null
  /** Véhicules conseillés pour les circuits choisis (null = pas de conseil) : jamais imposés. */
  recommendedVehicles?: string[] | null
  regions?: string[] | null
  nosyBeOption?: NosyBeOption
  /** Date de départ (AAAA-MM-JJ) : éligibilité au tarif spécial */
  startDate?: string | null
  onNosyBeOptionChangeAction?: (option: NosyBeOption) => void
  /** Signale au formulaire si l'option « véhicule embarqué » s'applique au voyage. */
  onShippingApplicableChangeAction?: (applicable: boolean) => void
  onVehicleChangeAction?: (code: string, label: string) => void
  onVehicleCountChangeAction?: (count: number) => void
  onEstimateChangeAction?: (estimate: QuoteEstimate | null) => void
}

const fmtDay = (iso: string | undefined, lang: 'fr' | 'en' | 'it') =>
  iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '…'


function formatMoney(amount: number, currency: string, locale: string): string {
  const intlLocale = locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR'
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${Math.round(amount).toLocaleString(intlLocale)} ${currency}`
  }
}

export function formatRange(
  min: number | null | undefined,
  max: number | null | undefined,
  currency: string,
  locale: string,
): string | null {
  if (typeof min !== 'number' || typeof max !== 'number') return null
  if (min === max) return formatMoney(min, currency, locale)
  return `${formatMoney(min, currency, locale)} – ${formatMoney(max, currency, locale)}`
}

export function QuoteEstimatePanel({
  locale,
  days,
  minDays,
  maxDays,
  programMinDays = null,
  vehicleCode,
  vehicleLabel,
  vehicleCount,
  destination = null,
  circuitSlug = null,
  circuitSlugs = null,
  circuitTitle = null,
  hideTitle = false,
  renderSplitAction,
  onVehiclesLoadedAction,
  travellers = null,
  recommendedVehicles = null,
  regions = null,
  nosyBeOption = NOSY_BE_DEFAULT_OPTION,
  startDate = null,
  onNosyBeOptionChangeAction,
  onShippingApplicableChangeAction,
  onVehicleChangeAction,
  onVehicleCountChangeAction,
  onEstimateChangeAction,
}: Props) {
  const t = useTranslations('quoteEstimate')
  const promoCopy = useCopy('quotePromo')
  const [vehicles, setVehicles] = useState<PublicVehicleOption[]>([])
  const [depositInfo, setDepositInfo] = useState<{ percent: number; method: string }>({
    percent: 30,
    method: 'Mobile Money',
  })
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable' | 'onRequest' | 'error'>('idle')
  const [estimate, setEstimate] = useState<QuoteEstimate | null>(null)

  const regionsKey = Array.isArray(regions) ? regions.join('|') : ''
  const circuitSlugsKey = Array.isArray(circuitSlugs) ? circuitSlugs.join('|') : ''
  const [shippingContext, setShippingContext] = useState<VehicleShippingContext | null>(null)
  const north = involvesNorth(circuitSlug, regions, shippingContext)
  const effectiveNosyBe: NosyBeOption | null = north ? nosyBeOption : null

  useEffect(() => {
    let active = true
    void listPublicVehiclesAction()
      .then((list) => {
        if (!active) return
        setVehicles(list)
        onVehiclesLoadedAction?.(list.length)
      })
      .catch(() => {
        if (active) onVehiclesLoadedAction?.(0)
      })
    void getPublicDepositInfoAction().then((info) => {
      if (active) setDepositInfo(info)
    })
    void getVehicleShippingContextAction().then((context) => {
      if (active) setShippingContext(context)
    })
    return () => {
      active = false
    }
    // Chargement unique à l'ouverture : la fonction de rappel du parent n'a pas à le relancer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    onShippingApplicableChangeAction?.(north)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [north])

  useEffect(() => {
    let active = true
    const publish = (next: QuoteEstimate | null) => {
      if (!active) return
      setEstimate(next)
      onEstimateChangeAction?.(next)
    }

    if (!vehicleCode) {
      setStatus('idle')
      publish(null)
      return
    }

    const safeCount = Number.isFinite(vehicleCount) && vehicleCount >= 1 ? Math.min(99, Math.floor(vehicleCount)) : 1
    const normalizedRegions = Array.isArray(regions)
      ? regions.map((r) => r.trim()).filter(Boolean)
      : null
    const normalizedCircuitSlugs = circuitSlugsKey
      ? circuitSlugsKey.split('|').filter(Boolean)
      : null

    const runSingle = async (d: number) =>
      calculateTripVehiclePriceAction({
        vehicleCode,
        days: d,
        vehicleCount: safeCount,
        destination,
        circuitSlug,
        circuitSlugs: normalizedCircuitSlugs,
        circuitTitle,
        regions: normalizedRegions,
        nosyBeOption: effectiveNosyBe,
        startDate,
        locale,
      })

    const hasExactDays = typeof days === 'number' && Number.isInteger(days) && days >= 1
    const hasRange =
      typeof minDays === 'number' &&
      typeof maxDays === 'number' &&
      Number.isInteger(minDays) &&
      Number.isInteger(maxDays) &&
      minDays >= 1 &&
      maxDays >= minDays

    if (!hasExactDays && !hasRange) {
      setStatus('idle')
      publish(null)
      return
    }

    setStatus('loading')

    const compute = async () => {
      try {
        if (hasExactDays) {
          const res = await runSingle(days)
          if (!active) return
          if (res && 'onRequest' in res) {
            setStatus('onRequest')
            publish(null)
            return
          }
          if (!res) {
            setStatus('unavailable')
            publish(null)
            return
          }
          const pct = depositInfo.percent
          setStatus('ready')
          publish({
            totalMin: res.total,
            totalMax: res.total,
            depositMin: Math.round((res.total * pct) / 100),
            depositMax: Math.round((res.total * pct) / 100),
            depositPercent: pct,
            paymentMethod: depositInfo.method,
            currency: res.currency,
            indicativeOnly: res.indicativeOnly,
            days: res.days,
            referenceTotal: res.total,
            referenceDays: res.days,
            rangeDays: null,
            vehicleName: res.vehicleName,
            nosyBeOption: effectiveNosyBe,
            vehicleFerryNotIncluded: res.vehicleFerryNotIncluded,
            fuelEstimate: res.fuelEstimate,
            promotion: res.promotion,
            breakdown: res.breakdown,
          })
          return
        }

        const [lowRes, highRes] = await Promise.all([runSingle(minDays!), runSingle(maxDays!)])
        if (!active) return
        if ((lowRes && 'onRequest' in lowRes) || (highRes && 'onRequest' in highRes)) {
          setStatus('onRequest')
          publish(null)
          return
        }
        const low = lowRes as Exclude<typeof lowRes, TripEstimateOnRequest>
        const high = highRes as Exclude<typeof highRes, TripEstimateOnRequest>
        if (!low || !high) {
          setStatus('unavailable')
          publish(null)
          return
        }
        const pct = depositInfo.percent
        const minTotal = Math.min(low.total, high.total)
        const maxTotal = Math.max(low.total, high.total)
        // Montant exact affiché = durée du programme (durée minimale) ; fourchette en complément.
        const refDeposit = Math.round((low.total * pct) / 100)
        setStatus('ready')
        publish({
          totalMin: minTotal,
          totalMax: maxTotal,
          referenceTotal: low.total,
          referenceDays: minDays!,
          rangeDays: { min: minDays!, max: maxDays! },
          depositMin: refDeposit,
          depositMax: refDeposit,
          depositPercent: pct,
          paymentMethod: depositInfo.method,
          currency: low.currency,
          indicativeOnly: low.indicativeOnly || high.indicativeOnly,
          days: null,
          vehicleName: low.vehicleName,
          nosyBeOption: effectiveNosyBe,
          vehicleFerryNotIncluded: low.vehicleFerryNotIncluded || high.vehicleFerryNotIncluded,
          fuelEstimate: low.fuelEstimate,
          promotion: low.promotion,
          breakdown: low.breakdown,
        })
      } catch {
        if (!active) return
        setStatus('error')
        publish(null)
      }
    }

    void compute()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    vehicleCode,
    vehicleCount,
    days,
    minDays,
    maxDays,
    destination,
    circuitSlug,
    circuitSlugsKey,
    circuitTitle,
    regionsKey,
    effectiveNosyBe,
    startDate,
    depositInfo.percent,
    depositInfo.method,
  ])

  const promoLang: 'fr' | 'en' | 'it' = locale === 'en' || locale === 'it' ? locale : 'fr'
  const totalText = estimate ? formatMoney(estimate.referenceTotal, estimate.currency, locale) : null
  const rangeText = estimate && estimate.rangeDays && estimate.totalMax > estimate.totalMin
    ? formatRange(estimate.totalMin, estimate.totalMax, estimate.currency, locale)
    : null
  const shortDates = estimate && estimate.days && programMinDays && estimate.days < programMinDays
  const depositText = estimate ? formatRange(estimate.depositMin, estimate.depositMax, estimate.currency, locale) : null
  const intlLocale = locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR'
  const fuelEstimateText = estimate?.fuelEstimate
    ? t(estimate.fuelEstimate.included ? 'fuelEstimate' : 'fuelPending', {
        amount: formatMoney(estimate.fuelEstimate.totalCostMGA, 'MGA', locale),
        litres: new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 }).format(estimate.fuelEstimate.estimatedLitres),
        distance: new Intl.NumberFormat(intlLocale).format(estimate.fuelEstimate.totalDistanceKm),
        vehicles: estimate.fuelEstimate.vehicleCount,
      })
    : t('fuelManual')

  // Capacité : assez de véhicules pour tous les voyageurs ; conseils selon les circuits, sans rien imposer
  const travellerCount = travellers && travellers > 0 ? travellers : 0
  const selectedVehicle = vehicles.find((v) => v.code === vehicleCode)
  const vehiclesFor = (capacity: number) => (capacity > 0 && travellerCount ? Math.ceil(travellerCount / capacity) : 1)
  const neededVehicles = selectedVehicle ? vehiclesFor(selectedVehicle.capacity) : 1
  const isRecommended = (code: string) => !recommendedVehicles || recommendedVehicles.includes(code)
  const recommendedNames = recommendedVehicles
    ? vehicles.filter((v) => recommendedVehicles.includes(v.code)).map((v) => v.name).join(', ')
    : ''
  // Un seul véhicule assez grand pour tout le groupe, adapté aux circuits choisis
  const biggerVehicle =
    selectedVehicle && neededVehicles > 1
      ? [...vehicles].filter((v) => v.capacity >= travellerCount && isRecommended(v.code)).sort((a, b) => a.capacity - b.capacity)[0]
      : undefined
  // Véhicule choisi moins adapté aux routes : le mieux adapté (le moins de véhicules, puis le plus petit)
  const betterSuited =
    selectedVehicle && !isRecommended(selectedVehicle.code)
      ? [...vehicles].filter((v) => isRecommended(v.code)).sort((a, b) => vehiclesFor(a.capacity) - vehiclesFor(b.capacity) || a.capacity - b.capacity)[0]
      : undefined

  useEffect(() => {
    // Nouveau véhicule choisi : juste le nombre nécessaire pour tous les voyageurs
    // (seulement quand le nombre de voyageurs est connu : la page Sur mesure garde le nombre saisi)
    if (travellerCount && selectedVehicle && onVehicleCountChangeAction) onVehicleCountChangeAction(neededVehicles)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVehicle?.code])
  const previousNeeded = useRef(neededVehicles)
  useEffect(() => {
    // Le groupe change : le nombre de véhicules suit (jamais en dessous du nécessaire) ;
    // un nombre choisi par le client au-dessus du nécessaire est gardé.
    if (selectedVehicle && onVehicleCountChangeAction) {
      if (vehicleCount < neededVehicles || vehicleCount === previousNeeded.current) onVehicleCountChangeAction(neededVehicles)
    }
    previousNeeded.current = neededVehicles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [neededVehicles])

  const titlePart = (
    <>
      {!hideTitle && (
        <div className="flex items-center gap-2 text-[#13302A]">
          <Car className="h-5 w-5 text-accent" aria-hidden="true" />
          <h3 className="font-sans text-base font-semibold">{t('title')}</h3>
        </div>
      )}

    </>
  )
  const noticePart = (
    <>
      <div className="space-y-2 rounded-xl bg-white/80 p-3 text-xs leading-5 text-slate-600">
        {depositInfo.percent > 0 && (
          <p className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#13302A]" aria-hidden="true" />
            <span>{t('depositNotice', { percent: depositInfo.percent })}</span>
          </p>
        )}
        <p className="flex items-start gap-2" data-testid="fuel-notice">
          <Fuel className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
          <span>{t('fuelNotice')}</span>
        </p>
        {status !== 'ready' && (
          <p className="pl-6 text-xs text-amber-900" data-testid="fuel-manual">
            {t('fuelManual')}
          </p>
        )}
      </div>

    </>
  )
  const vehiclePart = (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        {onVehicleChangeAction && (
          <div>
            <label htmlFor="quote-vehicle-select" className="mb-1.5 block text-sm font-medium text-[#13302A]">
              {t('vehicle')}
            </label>
            <select
              id="quote-vehicle-select"
              value={vehicleCode}
              onChange={(e) => {
                const code = e.target.value
                const found = vehicles.find((v) => v.code === code)
                onVehicleChangeAction(code, found?.name || '')
              }}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-[#13302A] focus:outline-none"
            >
              <option value="">{t('vehiclePlaceholder')}</option>
              {vehicles.map((v) => (
                <option key={v.code} value={v.code}>
                  {v.name} ({t('seats', { count: v.capacity })})
                  {recommendedVehicles && recommendedVehicles.includes(v.code) ? ` · ${t('optionRecommended')}` : ''}
                  {travellerCount > v.capacity && v.capacity > 0 ? ` · ${t('optionVehicles', { count: vehiclesFor(v.capacity), travellers: travellerCount })}` : ''}
                </option>
              ))}
            </select>
            {vehicleCode && !vehicles.some((v) => v.code === vehicleCode) && vehicleLabel && (
              <p className="mt-1 text-xs text-slate-500">{vehicleLabel}</p>
            )}
          </div>
        )}

        {onVehicleCountChangeAction && (
          <div>
            <label htmlFor="quote-vehicle-count" className="mb-1.5 block text-sm font-medium text-[#13302A]">
              {t('vehicleCount')}
            </label>
            <input
              id="quote-vehicle-count"
              type="number"
              min={neededVehicles}
              max={99}
              value={vehicleCount}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10)
                onVehicleCountChangeAction(Number.isFinite(n) && n >= neededVehicles ? Math.min(99, n) : neededVehicles)
              }}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:border-[#13302A] focus:outline-none"
            />
          </div>
        )}
      </div>

      {recommendedNames && !vehicleCode && (
        <p className="text-sm text-gray-700" data-testid="vehicle-recommended">{t('recommendedHint', { names: recommendedNames })}</p>
      )}

      {selectedVehicle && betterSuited && onVehicleChangeAction && (
        <div className="rounded-xl border border-[#13302A]/15 bg-white p-3 text-sm text-gray-700" data-testid="vehicle-suitability">
          <p>{t('notRecommended', { name: selectedVehicle.name, names: recommendedNames })}</p>
          <button
            type="button"
            onClick={() => onVehicleChangeAction(betterSuited.code, betterSuited.name)}
            className="mt-2 rounded-full border border-accent px-3 py-1 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white"
          >
            {t('chooseVehicle', { name: betterSuited.name })}
          </button>
        </div>
      )}

      {selectedVehicle && neededVehicles > 1 && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-3 text-sm text-gray-700" data-testid="vehicle-capacity">
          <p>{t('capacityNeeded', { travellers: travellerCount, count: neededVehicles, name: selectedVehicle.name, seats: selectedVehicle.capacity })}</p>
          {biggerVehicle && onVehicleChangeAction && (
            <p className="mt-1.5 flex flex-wrap items-center gap-2">
              <span>{t('capacityBigger', { name: biggerVehicle.name, seats: biggerVehicle.capacity })}</span>
              <button
                type="button"
                onClick={() => {
                  onVehicleChangeAction(biggerVehicle.code, biggerVehicle.name)
                  onVehicleCountChangeAction?.(1)
                }}
                className="rounded-full border border-accent px-3 py-1 text-xs font-semibold text-accent transition hover:bg-accent hover:text-white"
              >
                {t('chooseVehicle', { name: biggerVehicle.name })}
              </button>
            </p>
          )}
        </div>
      )}

      {north && onNosyBeOptionChangeAction && (
        <fieldset className="rounded-xl border border-[#13302A]/10 bg-white p-4" data-testid="nosy-be-option">
          <legend className="px-1 text-sm font-semibold text-[#13302A]">{t('nosyBeTitle')}</legend>
          <div className="mt-2 space-y-3">
            {(['diego', 'ferry'] as const).map((option) => (
              <label key={option} className="flex cursor-pointer items-start gap-3 text-sm">
                <input
                  type="radio"
                  name="nosyBeOption"
                  value={option}
                  checked={nosyBeOption === option}
                  onChange={() => onNosyBeOptionChangeAction(option)}
                  className="mt-1 h-4 w-4 text-[#13302A]"
                />
                <span>
                  <span className="block font-medium text-gray-900">{t(option === 'ferry' ? 'nosyBeFerry' : 'nosyBeStandard')}</span>
                  <span className="block text-xs leading-5 text-slate-600">{t(option === 'ferry' ? 'nosyBeFerryHelp' : 'nosyBeStandardHelp')}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

    </>
  )
  const amountPart = (
    <>
      {status === 'idle' && !vehicleCode && (
        <p className="text-sm text-slate-600">{t('needVehicle')}</p>
      )}
      {status === 'idle' && vehicleCode && (
        <p className="text-sm text-slate-600">{t('needCircuitOrDates')}</p>
      )}
      {status === 'loading' && (
        <p className="inline-flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#13302A]" aria-hidden="true" />
          {t('calculating')}
        </p>
      )}
      {status === 'unavailable' && (
        <p className="text-sm text-amber-800">{t('unavailable')}</p>
      )}
      {status === 'onRequest' && (
        <p className="text-sm text-slate-700">{t('comingSoonOnRequest')}</p>
      )}
      {status === 'error' && (
        <p className="text-sm text-amber-800">{t('error')}</p>
      )}

      {status === 'ready' && estimate && totalText && (
        <div className="space-y-2 rounded-xl border border-[#13302A]/10 bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm text-slate-600">
              {estimate.days
                ? `${t('total')} (${t('days', { days: estimate.days })})`
                : t('totalProgram', { days: estimate.referenceDays ?? 0 })}
            </span>
            <strong className="text-lg font-bold text-[#13302A]" data-testid="estimate-total">{totalText}</strong>
          </div>
          {rangeText && estimate.rangeDays && (
            <p className="text-xs text-slate-600" data-testid="estimate-range">
              {t('rangeNote', { range: rangeText, min: estimate.rangeDays.min, max: estimate.rangeDays.max })}
            </p>
          )}
          {estimate.promotion && (
            <div className="rounded-lg border border-accent/25 bg-accent/5 p-3" data-testid="estimate-promotion">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-accent">{promoCopy.label} · {estimate.promotion.title}</span>
                {estimate.promotion.eligible !== false && <strong className="text-lg font-bold text-accent">{formatMoney(estimate.promotion.specialTotal, estimate.currency, locale)}</strong>}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {estimate.promotion.eligible === false
                  ? fill(promoCopy.notEligible, { start: fmtDay(estimate.promotion.travelStart, promoLang), end: fmtDay(estimate.promotion.travelEnd, promoLang) })
                  : estimate.promotion.eligible === null && (estimate.promotion.travelStart || estimate.promotion.travelEnd)
                    ? fill(promoCopy.window, { start: fmtDay(estimate.promotion.travelStart, promoLang), end: fmtDay(estimate.promotion.travelEnd, promoLang) })
                    : promoCopy.applied}
              </p>
            </div>
          )}
          {shortDates && (
            <p className="rounded-lg bg-amber-50 p-2 text-xs font-medium text-amber-900" data-testid="estimate-short-dates">
              {t('shortDates', { days: estimate.days ?? 0, min: programMinDays ?? 0 })}
            </p>
          )}

          {estimate.depositPercent > 0 && depositText && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-slate-100 pt-2">
              <span className="text-sm text-slate-600">{t('deposit', { percent: estimate.depositPercent })}</span>
              <strong className="text-base font-semibold text-accent">{depositText}</strong>
            </div>
          )}

          <p className="pt-1 text-xs text-slate-500">{t('includes')}</p>
          <p className="flex items-start gap-2 text-xs text-slate-700" data-testid="fuel-estimate">
            <Fuel className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>{fuelEstimateText}</span>
          </p>
          {estimate.vehicleFerryNotIncluded && (
            <p className="text-xs font-medium text-amber-800">{t('nosyBeFerryFees')}</p>
          )}
          {estimate.breakdown && <PriceBreakdown breakdown={estimate.breakdown} locale={locale} open className="mt-1" />}
          <p className="text-xs text-slate-500">{t('indicative')}</p>
        </div>
      )}
    </>
  )

  if (renderSplitAction) {
    return renderSplitAction(
      <div className="space-y-4 rounded-2xl border border-[#13302A]/15 bg-[#F6F1E9] p-5">
        {titlePart}
        {vehiclePart}
      </div>,
      <div className="space-y-4 rounded-2xl border border-[#13302A]/15 bg-[#F6F1E9] p-5">
        {noticePart}
        {amountPart}
      </div>,
    )
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#13302A]/15 bg-[#F6F1E9] p-5">
      {titlePart}
      {noticePart}
      {vehiclePart}
      {amountPart}
    </div>
  )
}
