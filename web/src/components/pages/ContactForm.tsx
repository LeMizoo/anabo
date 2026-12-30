'use client'

import { circuitDurationRange } from '@/lib/duration-range'
import { ExtraDaysSuggestion } from './ExtraDaysSuggestion'
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { AlertCircle, CheckCircle2, FileText, Info, Loader2, Mail, MapPinned, Send, X } from 'lucide-react'
import { getTourRouteStops } from '@/lib/tour-routes'
import type { ContactFormBlock } from '@/lib/types'
import { getPublicCircuitDurations } from '@/lib/circuit-duration-actions'
import { brandTextColor, titleCase, titleSizeClass, headingFont, noBreak } from '@/lib/typography'
import { QuoteEstimatePanel, type QuoteEstimate } from './QuoteEstimatePanel'
import { FormGuide } from './FormGuide'
import { QuoteFormGuide, quoteStepId, type QuoteStepKey } from './QuoteFormGuide'
import { suggestEmail } from '@/lib/email-suggest'
import { QuoteReviewDialog } from './QuoteReviewDialog'
import { QuoteReceivedAt } from './QuoteReceivedAt'
import { NOSY_BE_DEFAULT_OPTION, type NosyBeOption } from '@/lib/nosy-be-option'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { isDryMonth } from '@/lib/season'
import { SeasonMark } from '@/components/ui/SeasonMark'
import { TripPreferencesFields } from './TripPreferencesFields'
import { CircuitSuggestion } from './CircuitSuggestion'
import { BOOK_PATH } from '@/lib/book-label'
import { OPEN_QUOTE_EVENT } from '@/components/ui/FromPrice'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { useCopy } from '@/lib/use-copy'
import { useToday } from '@/lib/use-today'
import { CountInput } from '@/components/ui/CountInput'
import { fill, type Copy } from '@/lib/copy'

type Circuit = {
  slug: string
  title: string
  routeStops?: string[] | null
  vehicles?: string[] | null
}

type RoadCondition = 'GOOD' | 'MEDIUM' | 'DIFFICULT'
type TravelSeason = 'DRY' | 'RAINY'

type PublicCircuitDuration = {
  circuitSlug: string
  season: TravelSeason
  roadCondition: RoadCondition
  minDays: number
  maxDays: number
}

type CircuitRange = {
  circuitSlug: string
  circuitTitle: string
  minDays: number
  maxDays: number
}

type Props = {
  block: ContactFormBlock
  circuits?: Circuit[]
  defaultCircuitSlug?: string
  defaultCircuitTitle?: string
  locale?: string
}

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 transition focus:border-[#13302A] focus:outline-none focus:ring-2 focus:ring-[#13302A]/15'

const DRAFT_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'country', 'message']

const labelClass = 'mb-1.5 block text-sm font-medium text-[#13302A]'

/** Étapes du circuit choisi (Antananarivo, Antsirabe…), sous sa liste déroulante. */
function CircuitStops({ stops, label }: { stops?: string[]; label: string }) {
  if (!stops || stops.length < 2) return null
  return (
    <div className="mt-2.5 flex items-start gap-2">
      <MapPinned className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
      <ol className="flex flex-wrap gap-1.5" aria-label={label}>
        {stops.map((stop, index) => (
          <li key={`${stop}-${index}`} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
            {stop.replace(/, Madagascar$/, '')}
          </li>
        ))}
      </ol>
    </div>
  )
}

/** Rubrique numérotée de la demande de devis, mise en avant. Le guide y amène (ancre). */
function FormStep({ step, children }: { step: { key: QuoteStepKey; n: number; title: string }; children: ReactNode }) {
  return (
    <section id={quoteStepId(step.key)} tabIndex={-1} className="min-w-0 scroll-mt-4 space-y-4 rounded-2xl border border-[#13302A]/10 bg-white/70 p-3.5 text-left focus:outline-none sm:p-5">
      <h3 className="flex items-center gap-2.5 font-sans text-base font-semibold text-[#13302A]">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-white" aria-hidden="true">{step.n}</span>
        {step.title}
      </h3>
      {children}
    </section>
  )
}

function detectSeasonFromDate(dateStr: string): TravelSeason | null {
  const match = dateStr.match(/^\d{4}-(\d{2})-\d{2}$/)
  if (!match) return null
  const month = Number(match[1])
  if (month < 1 || month > 12) return null
  return isDryMonth(month) ? 'DRY' : 'RAINY'
}

function getSeasonLabel(season: TravelSeason | null, tx: Copy): string {
  if (!season) return ''
  return season === 'DRY' ? tx.season_DRY : tx.season_RAINY
}

function getRoadConditionLabel(condition: RoadCondition, tx: Copy): string {
  return condition === 'GOOD' ? tx.road_GOOD : condition === 'MEDIUM' ? tx.road_MEDIUM : tx.road_DIFFICULT
}

export function ContactForm({
  block,
  circuits = [],
  defaultCircuitSlug = '',
  defaultCircuitTitle = '',
  locale: propLocale,
}: Props) {
  const t = useTranslations('contactForm')
  const te = useTranslations('quoteEstimate')
  const tx = useCopy('contactFormExtra')
  const guide = useCopy('contactFormGuide')
  const pathname = usePathname()

  const locale = useMemo(() => {
    if (propLocale) return propLocale
    const seg = pathname?.split('/')[1]
    return seg === 'en' || seg === 'it' ? seg : 'fr'
  }, [propLocale, pathname])

  // « both » : deux boutons sur la page (Nous contacter / Demander un devis), chacun ouvre son formulaire.
  const isChoice = block.formType === 'both'
  const [activeForm, setActiveForm] = useState<'contact' | 'quote' | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const isQuote = isChoice ? activeForm === 'quote' : block.formType === 'quote'

  const matchedDefaultCircuit = useMemo(() => {
    if (!defaultCircuitSlug && !defaultCircuitTitle) return null

    if (defaultCircuitSlug) {
      const bySlug = circuits.find(
        (item) => item.slug.toLowerCase() === defaultCircuitSlug.toLowerCase(),
      )
      if (bySlug) return bySlug
    }

    if (defaultCircuitTitle) {
      const normalizedTitle = defaultCircuitTitle.trim().toLowerCase()
      const byTitle = circuits.find(
        (item) => item.title.trim().toLowerCase() === normalizedTitle,
      )
      if (byTitle) return byTitle
    }

    return null
  }, [circuits, defaultCircuitSlug, defaultCircuitTitle])

  const initialCircuitSlug = matchedDefaultCircuit?.slug || defaultCircuitSlug || ''

  const circuitOptions = useMemo(() => {
    if (!defaultCircuitTitle || matchedDefaultCircuit) return circuits

    const slug = initialCircuitSlug || defaultCircuitTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    if (circuits.some((item) => item.slug === slug)) return circuits

    return [{ slug, title: defaultCircuitTitle }, ...circuits]
  }, [circuits, defaultCircuitTitle, matchedDefaultCircuit, initialCircuitSlug])

  const modalOpen = isChoice && activeForm !== null
  const closeModal = () => setActiveForm(null)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  // Faute de frappe probable dans l'e-mail (gmial.com…) : « Vouliez-vous dire … ? »
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null)
  const [reference, setReference] = useState('')
  const [receivedAt, setReceivedAt] = useState<string | null>(null)
  const [nosyBeOption, setNosyBeOption] = useState<NosyBeOption>(NOSY_BE_DEFAULT_OPTION)
  const [shippingApplicable, setShippingApplicable] = useState(false)
  const [selectedCircuit, setSelectedCircuit] = useState(initialCircuitSlug)
  const [extraCircuits, setExtraCircuits] = useState<string[]>([])
  const [startDate, setStartDate] = useState('')
  // Type de prestation (phase 3) : circuit, location de voiture avec chauffeur ou transfert
  const [serviceType, setServiceType] = useState<'CIRCUIT' | 'LOCATION_CHAUFFEUR' | 'TRANSFERT'>('CIRCUIT')
  const isCircuitService = serviceType === 'CIRCUIT'
  const [endDate, setEndDate] = useState('')
  // « Mes dates ne sont pas encore fixées » : la demande part sans dates
  const [datesOpen, setDatesOpen] = useState(false)
  const today = useToday()
  const [vehicleCode, setVehicleCode] = useState('')
  // null tant que la liste des véhicules n'est pas chargée
  const [vehiclesAvailable, setVehiclesAvailable] = useState<number | null>(null)
  const [pickupPlace, setPickupPlace] = useState('')
  const [dropoffPlace, setDropoffPlace] = useState('')
  const [vehicleLabel, setVehicleLabel] = useState('')
  const [vehicleCount, setVehicleCount] = useState(1)
  // Voyageurs : le nombre de véhicules s'ajuste à leur capacité
  const [adults, setAdults] = useState(2)
  const [childrenCount, setChildrenCount] = useState(0)
  const [estimate, setEstimate] = useState<QuoteEstimate | null>(null)
  const [reviewOpen, setReviewOpen] = useState(false)
  const pendingForm = useRef<HTMLFormElement | null>(null)
  // Coordonnées et message gardés si la fenêtre est fermée par erreur (clic à côté, Échap), remis à la réouverture.
  // Gardés seulement dans la page ouverte, rien n'est enregistré sur l'appareil.
  const formRef = useRef<HTMLFormElement | null>(null)
  const draft = useRef<Record<string, string>>({})
  // Centres d'intérêt et budget cochés
  const draftChoices = useRef<{ interests: string[]; budget: string }>({ interests: [], budget: '' })

  // Nombre de jours inclus (du 1er au 5 = 5 jours), comme le calcul du serveur.
  const tripDays = (() => {
    if (!startDate || !endDate) return null
    const a = Date.parse(`${startDate}T00:00:00Z`)
    const b = Date.parse(`${endDate}T00:00:00Z`)
    if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return null
    return Math.round((b - a) / 86_400_000) + 1
  })()
  const [durationData, setDurationData] = useState<PublicCircuitDuration[]>([])
  const [durationLoading, setDurationLoading] = useState(false)
  const [durationLoadError, setDurationLoadError] = useState(false)

  const selectedCircuitSlugs = useMemo(
    () => [
      ...(selectedCircuit ? [selectedCircuit] : []),
      ...extraCircuits,
    ],
    [selectedCircuit, extraCircuits],
  )

  useEffect(() => {
    if (!selectedCircuit && initialCircuitSlug) {
      setSelectedCircuit(initialCircuitSlug)
    }
  }, [initialCircuitSlug, selectedCircuit])

  // Arrivée depuis une promotion ou une escapade : elle est rappelée dans le message (modifiable) et le devis s’ouvre.
  const [promoNote, setPromoNote] = useState('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // Arrivée depuis une escapade du profil (/chauffeur-guide) : même principe que la promotion
    const escapade = params.get('escapade')
    const promo = params.get('promo') || escapade
    if (!promo) return
    const label = escapade
      ? tx.requestedEscape
      : tx.requestedOffer
    setPromoNote(`${label} : ${promo.slice(0, 150)}
`)
    setActiveForm('quote')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Arrivée depuis un circuit ou My Way : préselectionne le circuit et ses extensions.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requested = params.get('circuits')?.split(',') ?? [params.get('circuit') || '']
    const validSlugs = [...new Set(requested)]
      .map((slug) => circuits.find((item) => item.slug === slug)?.slug)
      .filter((slug): slug is string => !!slug)
    if (validSlugs.length === 0) return

    setSelectedCircuit(validSlugs[0])
    setExtraCircuits(validSlugs.slice(1))
    if (isChoice || params.has('circuits')) setActiveForm('quote')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circuits])

  // Case prix « Dès … » (signet) : /contact?devis=1 ouvre la demande de devis ; sur la page Contact même, un évènement.
  useEffect(() => {
    if (!isQuote && !isChoice) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('devis') === '1') setActiveForm('quote')
    const onOpen = (event: Event) => {
      const slug = (event as CustomEvent<{ circuit?: string } | undefined>).detail?.circuit
      if (slug && circuits.some((item) => item.slug === slug)) setSelectedCircuit(slug)
      setReference('')
      setReceivedAt(null)
      setError('')
      setActiveForm('quote')
    }
    window.addEventListener(OPEN_QUOTE_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_QUOTE_EVENT, onOpen)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [circuits])

  useEffect(() => {
    if (!modalOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      // Échap dans le récapitulatif ne ferme que le récapitulatif.
      if (e.key === 'Escape' && !document.getElementById('quote-review-title')) setActiveForm(null)
    }
    window.addEventListener('keydown', onKey)
    const trigger = triggerRef.current
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
      trigger?.focus()
    }
  }, [modalOpen])

  useEffect(() => {
    if (!modalOpen) return
    for (const [name, value] of Object.entries(draft.current)) {
      const field = formRef.current?.elements.namedItem(name)
      if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && value) field.value = value
    }
    for (const field of Array.from(formRef.current?.elements ?? [])) {
      if (!(field instanceof HTMLInputElement)) continue
      if (field.name === 'interests') field.checked = draftChoices.current.interests.includes(field.value)
      if (field.name === 'budget') field.checked = draftChoices.current.budget === field.value
    }
  }, [modalOpen, activeForm, serviceType])

  const openForm = (kind: 'contact' | 'quote', button: HTMLButtonElement) => {
    triggerRef.current = button
    setReference('')
    setReceivedAt(null)
    setError('')
    setActiveForm(kind)
  }

  useEffect(() => {
    let active = true

    if (selectedCircuitSlugs.length === 0) {
      setDurationData([])
      setDurationLoading(false)
      setDurationLoadError(false)
      return () => {
        active = false
      }
    }

    setDurationLoading(true)
    setDurationLoadError(false)

    getPublicCircuitDurations(selectedCircuitSlugs)
      .then((rows) => {
        if (!active) return
        setDurationData(rows)
        setDurationLoading(false)
      })
      .catch(() => {
        if (!active) return
        setDurationData([])
        setDurationLoading(false)
        setDurationLoadError(true)
      })

    return () => {
      active = false
    }
  }, [selectedCircuitSlugs])

  const detectedSeason = useMemo(
    () => detectSeasonFromDate(startDate),
    [startDate],
  )

  // Durées cumulées du circuit et de ses extensions (saison de la date de départ, sinon toute l'année).
  const durationRange = useMemo(
    () => circuitDurationRange(durationData, selectedCircuitSlugs, detectedSeason ?? null),
    [durationData, selectedCircuitSlugs, detectedSeason],
  )

  const circuitRanges = useMemo<CircuitRange[]>(
    () =>
      (durationRange?.perCircuit ?? []).map((item) => ({
        circuitSlug: item.circuitSlug,
        circuitTitle: circuitOptions.find((c) => c.slug === item.circuitSlug)?.title || item.circuitSlug,
        minDays: item.minDays,
        maxDays: item.maxDays,
      })),
    [durationRange, circuitOptions],
  )

  const combinedRange = useMemo(
    () => (durationRange ? { minDays: durationRange.minDays, maxDays: durationRange.maxDays } : null),
    [durationRange],
  )

  // Date de retour remplie toute seule : départ + durée du programme (jour de départ compté), tant que le client
  // ne l'a pas changée lui-même. Elle suit le circuit, les extensions et la saison de la date de départ.
  const endDateAuto = useRef(false)
  const [endDateIsAuto, setEndDateIsAuto] = useState(false)
  useEffect(() => {
    if (!isQuote || !isCircuitService) return
    if (endDate && !endDateAuto.current) return
    const days = combinedRange?.minDays
    const start = startDate ? Date.parse(`${startDate}T00:00:00Z`) : NaN
    if (!days || !Number.isFinite(start)) {
      if (endDateAuto.current) {
        endDateAuto.current = false
        setEndDateIsAuto(false)
        setEndDate('')
      }
      return
    }
    endDateAuto.current = true
    setEndDateIsAuto(true)
    setEndDate(new Date(start + (days - 1) * 86_400_000).toISOString().slice(0, 10))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, combinedRange?.minDays, isCircuitService, isQuote])
  const setEndDateByClient = (value: string) => {
    endDateAuto.current = false
    setEndDateIsAuto(false)
    setEndDate(value)
  }

  const availableRoadConditions = useMemo<RoadCondition[]>(() => {
    if (!detectedSeason || selectedCircuitSlugs.length === 0) return []

    const order: RoadCondition[] = ['GOOD', 'MEDIUM', 'DIFFICULT']
    return order.filter((cond) =>
      selectedCircuitSlugs.some((slug) =>
        durationData.some(
          (row) =>
            row.circuitSlug === slug &&
            row.season === detectedSeason &&
            row.roadCondition === cond,
        ),
      ),
    )
  }, [detectedSeason, selectedCircuitSlugs, durationData])

  const activeCircuitTitle = useMemo(() => {
    if (!selectedCircuit) return ''
    return circuitOptions.find((item) => item.slug === selectedCircuit)?.title || selectedCircuit
  }, [circuitOptions, selectedCircuit])

  const toggleExtraCircuit = (slug: string) => {
    setExtraCircuits(prev =>
      prev.includes(slug) ? prev.filter(s => s !== slug) : [...prev, slug],
    )
  }

  const durationEstimateTitle =
    tx.indicativeDurationEstimate

  // Rubriques de la demande de devis, dans l'ordre de l'écran (celles qui ne s'affichent pas ne comptent pas) :
  // leur titre et leur numéro servent au formulaire et à son guide
  const stepTitles: [QuoteStepKey, string, boolean][] = [
    ['service', tx.service_legend, true],
    ['wishes', tx.section_wishes, serviceType !== 'TRANSFERT'],
    ['circuit', t('circuit'), isCircuitService && circuitOptions.length > 0],
    ['dates', tx.section_dates, true],
    ['participants', tx.section_participants, true],
    ['vehicle', tx.section_vehicle, serviceType !== 'TRANSFERT'],
    ['amount', tx.section_amount, serviceType !== 'TRANSFERT'],
    ['booking', tx.section_booking, true],
  ]
  const steps = stepTitles.filter(([, , shown]) => shown).map(([key, title], index) => ({ key, title, n: index + 1 }))
  const step = (key: QuoteStepKey) => steps.find((s) => s.key === key) ?? { key, title: '', n: 0 }
  // Véhicules conseillés : ceux qui conviennent à tous les circuits choisis qui en précisent (null = pas de conseil).
  // Ce n'est qu'un conseil : le client garde le choix de son véhicule.
  const recommendedVehicles = (() => {
    const lists = selectedCircuitSlugs
      .map((slug) => circuits.find((c) => c.slug === slug)?.vehicles)
      .filter((list): list is string[] => Array.isArray(list) && list.length > 0)
    if (lists.length === 0) return null
    const common = lists.reduce((acc, list) => acc.filter((code) => list.includes(code)))
    return common.length > 0 ? common : null
  })()
  const chooseCircuit = (next: string) => {
    setSelectedCircuit(next)
    // Plus de circuit principal : les extensions disparaissent avec lui.
    setExtraCircuits(prev => (next ? prev.filter(s => s !== next) : []))
  }

  const stopsOf = (slug: string) => {
    const circuit = circuits.find((c) => c.slug === slug)
    return getTourRouteStops({ slug, pageType: 'circuit', routeStops: circuit?.routeStops })
  }

  // Rubrique « Booking » masquée tant que le voyage n'est pas décrit (rubriques 1 à 4) : ce qu'il reste à remplir.
  const missingSteps = !isQuote
    ? []
    : [
        ...(isCircuitService && circuitOptions.length > 0 && !selectedCircuit ? [tx.missing_circuit] : []),
        ...(serviceType === 'TRANSFERT' && (!pickupPlace.trim() || !dropoffPlace.trim()) ? [tx.missing_transfer] : []),
        ...(serviceType !== 'TRANSFERT' && !vehicleCode && vehiclesAvailable !== 0 ? [tx.missing_vehicle] : []),
        ...(!startDate && !datesOpen ? [tx.missing_startDate] : []),
      ]
  const bookingReady = missingSteps.length === 0

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isQuote && !reviewOpen) {
      pendingForm.current = event.currentTarget
      setError('')
      setReviewOpen(true)
      return
    }
    await sendRequest(event.currentTarget)
  }

  async function sendRequest(formElement: HTMLFormElement) {
    setError('')
    setReference('')
    setSending(true)

    const form = new FormData(formElement)

    const circuitSlug = isCircuitService ? String(form.get('circuitSlug') || '') : ''
    let circuitTitle = circuitOptions.find(c => c.slug === circuitSlug)?.title || ''

    if (isCircuitService && extraCircuits.length > 0) {
      const extraTitles = extraCircuits
        .map(slug => circuitOptions.find(c => c.slug === slug)?.title)
        .filter(Boolean)

      if (circuitTitle) {
        circuitTitle += ` + Extensions : ${extraTitles.join(', ')}`
      } else {
        circuitTitle = `Extensions : ${extraTitles.join(', ')}`
      }
    }

    const payload = {
      locale,
      circuitSlug: circuitSlug || (isCircuitService && extraCircuits.length > 0 ? 'extensions' : ''),
      ...(isQuote ? { serviceType } : {}),
      ...(isQuote && serviceType === 'TRANSFERT' ? { pickupPlace: String(form.get('pickupPlace') || '').trim(), dropoffPlace: String(form.get('dropoffPlace') || '').trim() } : {}),
      circuitTitle,
      firstName: String(form.get('firstName') || '').trim(),
      lastName: String(form.get('lastName') || '').trim(),
      email: String(form.get('email') || '').trim(),
      phone: String(form.get('phone') || '').trim(),
      country: String(form.get('country') || '').trim(),
      ...(isQuote && datesOpen ? { datesOpen: true } : {}),
      startDate: String(form.get('startDate') || ''),
      endDate: String(form.get('endDate') || ''),
      // Valeurs retenues par le formulaire (un champ peut être vide pendant la saisie)
      adults,
      children: childrenCount,
      message: String(form.get('message') || '').trim(),
      ...(isQuote && serviceType !== 'TRANSFERT' ? { interests: form.getAll('interests').map(String), budget: String(form.get('budget') || '') || undefined } : {}),
      website: String(form.get('website') || ''),
      ...(isQuote && vehicleCode && serviceType !== 'TRANSFERT' ? { vehicleCode, vehicleLabel, vehicleCount } : {}),
      // Circuits choisis (principal + extensions) : le serveur recalcule la même durée de référence.
      ...(isQuote && isCircuitService && selectedCircuitSlugs.length > 0 ? { circuitSlugs: selectedCircuitSlugs } : {}),
      ...(isQuote && shippingApplicable ? { nosyBeOption } : {}),
    }

    try {
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      // Réponse illisible (serveur en redémarrage) : message clair dans la langue du voyageur
      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(result.error || t('error'))
        setReviewOpen(false)
        return
      }

      setReference(result.reference || '')
      setReceivedAt(typeof result.createdAt === 'string' ? result.createdAt : null)
      setSelectedCircuit(initialCircuitSlug)
      setExtraCircuits([])
      setStartDate('')
      setEndDate('')
      setDatesOpen(false)
      endDateAuto.current = false
      setEndDateIsAuto(false)
      setVehicleCode('')
      setVehicleLabel('')
      setVehicleCount(1)
      setAdults(2)
      setChildrenCount(0)
      setEstimate(null)
      setReviewOpen(false)
      pendingForm.current = null
      draft.current = {}
      draftChoices.current = { interests: [], budget: '' }
      formElement.reset()
    } catch {
      // Connexion coupée : la saisie reste en place, le voyageur peut renvoyer
      setError(t('error'))
      setReviewOpen(false)
    } finally {
      setSending(false)
    }
  }

  // Dans la fenêtre (mode « both »), le titre indique le formulaire ouvert.
  const formHeading = isChoice ? t(isQuote ? 'quoteTitle' : 'contactTitle') : block.title
  const formContent = (
    <div className="rounded-3xl bg-[#F6F1E9] p-6 shadow-sm md:p-10">
      {formHeading && (
        <h2
          className={`mb-3 pr-10 text-center ${titleSizeClass(isChoice ? 'h3' : block.titleSize)} ${headingFont(block.titleFont, formHeading)} ${block.titleWeight || 'font-normal'}`}
          style={{ color: brandTextColor(block.titleColor || 'navy') }}
        >
          <AccentTitle text={titleCase(formHeading, locale)} />
        </h2>
      )}

      {block.description && !isChoice && (
        <p className="mx-auto mb-8 max-w-2xl text-center text-gray-600">
          {block.description}
        </p>
      )}

      {isQuote && !reference && <QuoteFormGuide locale={locale} service={serviceType} steps={steps} vehicleRequired={vehiclesAvailable !== 0} />}
      {!isQuote && !reference && (
        <FormGuide
          title={guide.title}
          after={guide.after}
          steps={[
            { id: 'firstName', title: guide.details_title, text: guide.details, need: 'required' },
            { id: 'message', title: guide.message_title, text: guide.message, need: 'optional' },
          ]}
        >
          {isChoice && (
            <p>
              {noBreak(guide.quote)}{' '}
              <button type="button" onClick={() => setActiveForm('quote')} className="font-semibold text-[#13302A] underline underline-offset-4">{guide.quote_link}</button>
            </p>
          )}
        </FormGuide>
      )}

      {reference ? (
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center text-green-900">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-green-600" />
          <h3 className="text-lg font-semibold">{t('successTitle')}</h3>
          <p className="mt-1 text-sm">{t('successBody')}</p>
          <p className="mt-3 inline-block rounded-lg bg-white px-4 py-2 font-mono text-sm font-semibold text-[#13302A] shadow-xs">
            {t('referenceLabel')} : {reference}
          </p>
          <div>
            <QuoteReceivedAt iso={receivedAt} locale={locale} />
          </div>
          <Link href={`/${locale}/compte`} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#13302A] underline underline-offset-4">
            <LinkIcon href="/my-way" />
            {t('myWayLink')}
          </Link>
        </div>
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onChange={(e) => {
            const field = e.target as unknown as HTMLInputElement
            if (DRAFT_FIELDS.includes(field.name)) draft.current[field.name] = field.value
            if (field.name === 'budget') draftChoices.current.budget = field.value
            if (field.name === 'interests') {
              const others = draftChoices.current.interests.filter((x) => x !== field.value)
              draftChoices.current.interests = field.checked ? [...others, field.value] : others
            }
          }}
          className="space-y-5"
        >
          {/* Champ anti-spam invisible pour les humains */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          {isQuote ? (
            <>
              {/* Fenêtre « Demande de devis » : le voyage d'abord (circuit, estimation, durée), les coordonnées ensuite (Booking). */}
              <FormStep step={step('service')}>
              {isQuote && (
                <fieldset>
                  <legend className="sr-only">{tx.service_legend}</legend>
                  <div className="mt-1 grid gap-2 sm:grid-cols-3" role="radiogroup">
                    {(['CIRCUIT', 'LOCATION_CHAUFFEUR', 'TRANSFERT'] as const).map((value) => (
                      <label
                        key={value}
                        className={`flex cursor-pointer flex-col rounded-xl border px-3.5 py-2.5 text-sm transition ${serviceType === value ? 'border-[#13302A] bg-[#13302A] text-white' : 'border-gray-200 bg-white text-gray-700 hover:border-[#13302A]/40'}`}
                      >
                        <input type="radio" name="serviceType" value={value} checked={serviceType === value} onChange={() => setServiceType(value)} className="sr-only" />
                        <span className="font-semibold">{tx[`service_${value}_title`]}</span>
                        <span className={`text-xs ${serviceType === value ? 'text-white/75' : 'text-gray-500'}`}>{tx[`service_${value}_hint`]}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              {isQuote && serviceType === 'TRANSFERT' && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pickupPlace" className={labelClass}>{tx.service_pickup}</label>
                    <input id="pickupPlace" name="pickupPlace" type="text" maxLength={191} value={pickupPlace} onChange={(e) => setPickupPlace(e.target.value)} placeholder={tx.service_pickupPlaceholder} className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="dropoffPlace" className={labelClass}>{tx.service_dropoff}</label>
                    <input id="dropoffPlace" name="dropoffPlace" type="text" maxLength={191} value={dropoffPlace} onChange={(e) => setDropoffPlace(e.target.value)} placeholder={tx.service_dropoffPlaceholder} className={inputClass} />
                  </div>
                  <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">{tx.service_transferNote}</p>
                </div>
              )}

              </FormStep>

              {/* Les envies d'abord, comme dans une conversation : elles guident le choix du circuit (facultatif) */}
              {serviceType !== 'TRANSFERT' && (
                <FormStep step={step('wishes')}>
                  <TripPreferencesFields locale={locale}>
                    {({ interests, budget }) => isCircuitService && circuits.length > 0 && interests.length > 0 && (
                      <CircuitSuggestion
                        key={`${interests.join()}|${budget}`}
                        locale={locale === 'en' || locale === 'it' ? locale : 'fr'}
                        interests={interests}
                        budget={budget}
                        travellers={adults + childrenCount}
                        circuits={circuitOptions}
                        stopsOf={stopsOf}
                        selected={selectedCircuit}
                        onSelectAction={chooseCircuit}
                      />
                    )}
                  </TripPreferencesFields>
                </FormStep>
              )}

              {/* Enchaînement de plusieurs circuits : fin en région, retour à vide, relais possible (même texte que Sur mesure), lu avant de choisir */}
              {isCircuitService && circuitOptions.length > 1 && (
                <div className={`flex gap-3 rounded-2xl border p-4 text-left text-sm text-gray-700 ${extraCircuits.length > 0 ? 'border-accent/40 bg-accent/5' : 'border-[#13302A]/15 bg-white/70'}`}>
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                  <p>
                    <strong className="block text-[#13302A]">{te('combineInfoTitle')}</strong>
                    {te('combineInfo')}
                  </p>
                </div>
              )}

              {isCircuitService && circuitOptions.length > 0 && (
                <FormStep step={step('circuit')}>
                  <div>
                    <label htmlFor="circuitSlug" className="sr-only">
                      {t('circuit')}
                    </label>
                    <select
                      id="circuitSlug"
                      name="circuitSlug"
                      value={selectedCircuit}
                      onChange={(e) => chooseCircuit(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">{t('circuitPlaceholder')}</option>
                      {circuitOptions.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                    {selectedCircuit && <CircuitStops stops={stopsOf(selectedCircuit)} label={tx.circuitStops} />}
                  </div>

                  {/* Extensions : seulement une fois le circuit principal choisi ; une liste déroulante par extension,
                      comme le circuit principal ; la dernière, vide, en ajoute une autre. */}
                  {selectedCircuit && circuitOptions.length > 1 && (
                    <div>
                      <p className={labelClass}>{t('extraCircuits')}</p>
                      <div className="space-y-2">
                        {extraCircuits.map((slug, index) => (
                          <div key={slug}>
                          <div className="flex items-center gap-2">
                            <select
                              value={slug}
                              aria-label={`${t('extraCircuits')} ${index + 1}`}
                              onChange={(e) => {
                                const next = e.target.value
                                setExtraCircuits(prev => prev.map((s, i) => (i === index ? next : s)))
                              }}
                              className={`${inputClass} min-w-0 flex-1`}
                            >
                              {circuitOptions
                                .filter((c) => c.slug !== selectedCircuit && (c.slug === slug || !extraCircuits.includes(c.slug)))
                                .map((c) => (
                                  <option key={c.slug} value={c.slug}>
                                    {c.title}
                                  </option>
                                ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => toggleExtraCircuit(slug)}
                              aria-label={tx.removeExtension}
                              title={tx.removeExtension}
                              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition hover:border-red-300 hover:text-red-600"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                          <CircuitStops stops={stopsOf(slug)} label={tx.circuitStops} />
                          </div>
                        ))}
                        {circuitOptions.some((c) => c.slug !== selectedCircuit && !extraCircuits.includes(c.slug)) && (
                          <select
                            value=""
                            aria-label={t('extraCircuits')}
                            onChange={(e) => {
                              if (e.target.value) toggleExtraCircuit(e.target.value)
                            }}
                            className={inputClass}
                          >
                            <option value="">{tx.extensionPlaceholder}</option>
                            {circuitOptions
                              .filter((c) => c.slug !== selectedCircuit && !extraCircuits.includes(c.slug))
                              .map((c) => (
                                <option key={c.slug} value={c.slug}>
                                  {c.title}
                                </option>
                              ))}
                          </select>
                        )}
                      </div>
                    </div>
                  )}
                </FormStep>
              )}

              {/* Ordre de la demande : type, circuit, dates (nombre de jours calculé), participants, véhicule et montant estimé, puis Booking */}
              <FormStep step={step('dates')}>
              {/* Dates : uniquement pour une demande de devis. */}
              {isQuote && (
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#13302A]/10 bg-white px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={datesOpen}
                    onChange={(e) => {
                      setDatesOpen(e.target.checked)
                      if (e.target.checked) {
                        setStartDate('')
                        setEndDateByClient('')
                      }
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#13302A]"
                  />
                  <span>
                    <span className="font-medium text-[#13302A]">{tx.datesOpen}</span>
                    {datesOpen && <span className="mt-0.5 block text-gray-600">{tx.datesOpenHint}</span>}
                  </span>
                </label>
              )}
              {isQuote && !datesOpen && (
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="startDate" className={labelClass}>
                    {t('startDate')}
                  </label>
                  <input
                    id="startDate"
                    name="startDate"
                    type="date"
                    min={today || undefined}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="endDate" className={labelClass}>
                    {t('endDate')}
                  </label>
                  <input
                    id="endDate"
                    name="endDate"
                    type="date"
                    min={startDate || today || undefined}
                    value={endDate}
                    onChange={(e) => setEndDateByClient(e.target.value)}
                    className={inputClass}
                  />
                  {endDateIsAuto && endDate && <p className="mt-1 text-xs text-gray-500">{tx.endDateAuto}</p>}
                </div>
              </div>
              )}

              {isQuote && !datesOpen && (
                <p className="flex items-center justify-between gap-3 rounded-xl border border-[#13302A]/10 bg-white px-4 py-3 text-sm">
                  <span className="font-medium text-[#13302A]">{tx.tripDaysLabel}</span>
                  {tripDays ? (
                    <span className="font-semibold text-[#13302A]">{tripDays} {tx.days}</span>
                  ) : (
                    <span className="text-right text-xs text-gray-500">{tx.tripDaysHint}</span>
                  )}
                </p>
              )}

              {isQuote && isCircuitService && selectedCircuitSlugs.length > 0 && (
                <div className="rounded-2xl border border-[#13302A]/15 bg-white/80 p-4 text-sm text-gray-700">
                  <p className="font-semibold text-[#13302A]">{durationEstimateTitle}</p>
                  {!startDate && !datesOpen ? (
                    <p className="mt-1 text-xs text-gray-500">
                      {tx.selectADepartureDate}
                    </p>
                  ) : durationLoading ? (
                    <p className="mt-1 text-xs text-gray-500">
                      {tx.loadingIndicativeDurations}
                    </p>
                  ) : durationLoadError ? (
                    <p className="mt-1 text-xs text-amber-700">
                      {tx.indicativeDurationsAreTemporarily}
                    </p>
                  ) : combinedRange ? (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs text-gray-600">
                        {detectedSeason && <SeasonMark season={detectedSeason} className="mr-1.5" />}
                        {detectedSeason
                          ? getSeasonLabel(detectedSeason, tx)
                          : tx.allSeasonsAddYour}
                        {detectedSeason && availableRoadConditions.length > 0 && (
                          <>
                            {' · '}
                            {tx.roadConditions}
                            {availableRoadConditions
                              .map((cond) => getRoadConditionLabel(cond, tx))
                              .join(', ')}
                          </>
                        )}
                      </p>
                      <p className="text-sm font-semibold text-[#13302A]">
                        {combinedRange.minDays === combinedRange.maxDays
                          ? `${combinedRange.minDays} ${tx.days}`
                          : `${combinedRange.minDays} – ${combinedRange.maxDays} ${tx.days}`}
                      </p>
                      {circuitRanges.length > 1 && (
                        <ul className="mt-1 space-y-0.5 text-xs text-gray-600">
                          {circuitRanges.map((item) => (
                            <li key={item.circuitSlug}>
                              {item.circuitTitle} : {item.minDays === item.maxDays ? `${item.minDays} j` : `${item.minDays}–${item.maxDays} j`}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-gray-500">
                      {tx.noIndicativeDurationIs}
                    </p>
                  )}
                </div>
              )}

              {/* Dates plus longues que le programme : circuit complémentaire ou retour ajusté, au choix du client. */}
              {isQuote && (
                <ExtraDaysSuggestion
                  locale={locale}
                  days={tripDays}
                  programme={combinedRange ? { min: combinedRange.minDays, max: combinedRange.maxDays } : null}
                  startDate={startDate}
                  season={detectedSeason ?? null}
                  candidates={circuitOptions.filter((c) => c.slug !== 'sur-mesure' && !selectedCircuitSlugs.includes(c.slug)).map((c) => ({ slug: c.slug, title: c.title }))}
                  onAddCircuitAction={(slug) => {
                    if (!selectedCircuit) setSelectedCircuit(slug)
                    else if (!extraCircuits.includes(slug)) toggleExtraCircuit(slug)
                  }}
                  onSetEndDateAction={setEndDateByClient}
                />
              )}

              </FormStep>

              <FormStep step={step('participants')}>
              {isQuote && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="adults" className={labelClass}>
                      {t('adults')}
                    </label>
                    <CountInput id="adults" name="adults" label={t('adults')} min={1} value={adults} onChangeAction={setAdults} />
                  </div>

                  <div>
                    <label htmlFor="children" className={labelClass}>
                      {t('children')}
                    </label>
                    <CountInput id="children" name="children" label={t('children')} min={0} value={childrenCount} onChangeAction={setChildrenCount} />
                  </div>
                </div>
              )}

              </FormStep>

              {/* Deux rubriques : le véhicule, puis le montant estimé */}
              {serviceType !== 'TRANSFERT' && (
                <QuoteEstimatePanel
                  locale={locale}
                  days={tripDays}
                  minDays={tripDays || !isCircuitService ? null : combinedRange?.minDays ?? null}
                  maxDays={tripDays || !isCircuitService ? null : combinedRange?.maxDays ?? null}
                  programMinDays={isCircuitService ? combinedRange?.minDays ?? null : null}
                  vehicleCode={vehicleCode}
                  vehicleLabel={vehicleLabel}
                  vehicleCount={vehicleCount}
                  circuitSlug={isCircuitService ? selectedCircuit || null : null}
                  circuitSlugs={isCircuitService ? selectedCircuitSlugs : []}
                  circuitTitle={activeCircuitTitle || null}
                  hideTitle
                  renderSplitAction={(vehiclePart, amountPart) => (
                    <>
                      <FormStep step={step('vehicle')}>{vehiclePart}</FormStep>
                      <FormStep step={step('amount')}>{amountPart}</FormStep>
                    </>
                  )}
                  onVehiclesLoadedAction={setVehiclesAvailable}
                  travellers={adults + childrenCount}
                  recommendedVehicles={isCircuitService ? recommendedVehicles : null}
                  regions={extraCircuits.length > 0 ? extraCircuits : null}
                  nosyBeOption={nosyBeOption}
                  startDate={startDate || null}
                  onNosyBeOptionChangeAction={setNosyBeOption}
                  onShippingApplicableChangeAction={setShippingApplicable}
                  onVehicleChangeAction={(code, label) => {
                    setVehicleCode(code)
                    setVehicleLabel(label)
                  }}
                  onVehicleCountChangeAction={setVehicleCount}
                  onEstimateChangeAction={setEstimate}
                />
              )}

              <FormStep step={step('booking')}>
                {!bookingReady && (
                  <div className="rounded-xl border border-dashed border-[#13302A]/25 bg-white/60 p-4 text-sm text-gray-600">
                    <p className="font-medium text-[#13302A]">{tx.bookingLocked}</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {missingSteps.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {/* Masqué, pas retiré : ce qui a déjà été saisi reste en place. */}
                <div hidden={!bookingReady} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="firstName" className={labelClass}>
                      {t('firstName')} *
                    </label>
                    <input
                      id="firstName"
                      name="firstName"
                      type="text"
                      required
                      placeholder={t('firstNamePlaceholder')}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label htmlFor="lastName" className={labelClass}>
                      {t('lastName')} *
                    </label>
                    <input
                      id="lastName"
                      name="lastName"
                      type="text"
                      required
                      placeholder={t('lastNamePlaceholder')}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className={labelClass}>
                      {t('email')} *
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      placeholder={t('emailPlaceholder')}
                      className={inputClass}
                      onBlur={(e) => setEmailSuggestion(suggestEmail(e.currentTarget.value))}
                      onChange={() => emailSuggestion && setEmailSuggestion(null)}
                    />
                    {emailSuggestion && (
                      <button
                        type="button"
                        onClick={() => {
                          const input = document.getElementById('email') as HTMLInputElement | null
                          if (input) input.value = emailSuggestion
                          draft.current.email = emailSuggestion
                          setEmailSuggestion(null)
                        }}
                        className="mt-1.5 text-left text-sm text-[#B4541E] underline underline-offset-2"
                      >
                        {fill(tx.emailSuggest, { email: emailSuggestion })}
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="phone" className={labelClass}>
                      {t('phone')} *
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder={t('phonePlaceholder')}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="country" className={labelClass}>
                      {t('country')}
                    </label>
                    <input
                      id="country"
                      name="country"
                      type="text"
                      placeholder={t('countryPlaceholder')}
                      className={inputClass}
                    />
                  </div>

                </div>

                <div>
                  <label htmlFor="message" className={labelClass}>
                    {t('message')}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    key={promoNote || 'message'}
                    defaultValue={promoNote}
                    rows={4}
                    placeholder={isQuote ? t('quoteMessagePlaceholder') : t('messagePlaceholder')}
                    className={inputClass}
                  />
                </div>

                </div>
              </FormStep>
            </>
          ) : (
            <>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className={labelClass}>
                  {t('firstName')} *
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  required
                  placeholder={t('firstNamePlaceholder')}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="lastName" className={labelClass}>
                  {t('lastName')} *
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  required
                  placeholder={t('lastNamePlaceholder')}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className={labelClass}>
                  {t('email')} *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder={t('emailPlaceholder')}
                  className={inputClass}
                  onBlur={(e) => setEmailSuggestion(suggestEmail(e.currentTarget.value))}
                  onChange={() => emailSuggestion && setEmailSuggestion(null)}
                />
                {emailSuggestion && (
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.getElementById('email') as HTMLInputElement | null
                      if (input) input.value = emailSuggestion
                      draft.current.email = emailSuggestion
                      setEmailSuggestion(null)
                    }}
                    className="mt-1.5 text-left text-sm text-[#B4541E] underline underline-offset-2"
                  >
                    {fill(tx.emailSuggest, { email: emailSuggestion })}
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="phone" className={labelClass}>
                  {t('phone')} *
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder={t('phonePlaceholder')}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="country" className={labelClass}>
                  {t('country')}
                </label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  placeholder={t('countryPlaceholder')}
                  className={inputClass}
                />
              </div>

            </div>
            <div>
              <label htmlFor="message" className={labelClass}>
                {t('message')}
              </label>
              <textarea
                id="message"
                name="message"
                key={promoNote || 'message'}
                defaultValue={promoNote}
                rows={4}
                placeholder={isQuote ? t('quoteMessagePlaceholder') : t('messagePlaceholder')}
                className={inputClass}
              />
            </div>

            </>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={sending}
            className={`${isQuote && !bookingReady ? 'hidden' : 'inline-flex'} w-full items-center justify-center gap-2 rounded-full bg-[#13302A] px-8 py-3.5 font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#1E4A3F] disabled:opacity-60 sm:w-auto`}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" aria-hidden="true" />}
            {sending
              ? t('sending')
              : isQuote
                ? t('submitQuote')
                : t('submit')}
          </button>
        </form>
      )}
      <QuoteReviewDialog
        open={reviewOpen}
        locale={locale}
        estimate={estimate}
        sending={sending}
        onCancelAction={() => setReviewOpen(false)}
        onConfirmAction={() => { if (pendingForm.current) void sendRequest(pendingForm.current) }}
      />
    </div>
  )

  if (isChoice) {
    return (
      <section className="container-custom mx-auto max-w-3xl px-4">
        <div className="rounded-3xl bg-[#F6F1E9] p-6 text-center shadow-sm md:p-10">
          {block.title && (
            <h2
              className={`mb-3 ${titleSizeClass(block.titleSize)} ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'}`}
              style={{ color: brandTextColor(block.titleColor) }}
            >
              <AccentTitle text={titleCase(block.title, locale)} />
            </h2>
          )}
          {block.description && <p className="mx-auto mb-8 max-w-2xl text-gray-600">{block.description}</p>}
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={activeForm === 'contact'}
              onClick={(e) => openForm('contact', e.currentTarget)}
              className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-[#13302A] bg-white px-7 py-3 font-semibold text-[#13302A] transition hover:-translate-y-0.5 hover:bg-[#13302A]/5"
            >
              <Mail className="h-5 w-5" aria-hidden="true" />
              {t('openContact')}
            </button>
            {/* Règle d'or : WhatsApp me, Écrivez-moi, l'estimation (ouvre la demande de devis) puis « Réserver mon voyage » (Sur mesure) */}
            <QuoteRow locale={locale}>
              <Link
                href={`/${locale}${BOOK_PATH}`}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#13302A] px-7 py-3 font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#1E4A3F] sm:flex-initial"
              >
                <FileText className="h-5 w-5 shrink-0" aria-hidden="true" />
                {t('openQuote')}
              </Link>
            </QuoteRow>
          </div>
        </div>
        {modalOpen && renderModal()}
      </section>
    )
  }

  return (
    <section className="container-custom mx-auto max-w-3xl px-4">
      {formContent}
    </section>
  )

  function renderModal() {
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) closeModal()
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(isQuote ? 'quoteTitle' : 'contactTitle')}
          className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl"
        >
          <button
            type="button"
            onClick={closeModal}
            aria-label={t('close')}
            className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white text-gray-700 shadow-md transition hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
          {formContent}
        </div>
      </div>
    )
  }
}