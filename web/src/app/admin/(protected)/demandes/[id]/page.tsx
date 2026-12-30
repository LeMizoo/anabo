import { formatMgDate, formatMgDateTime, formatTimestamp, formatTripDate } from '@/lib/datetime'
import { EXPIRY_AUTHOR, STALE_FOLLOW_UP_DAYS, STALE_LOST_DAYS } from '@/lib/quote-expiry'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { StatusUpdateForm } from '@/components/admin/StatusUpdateForm'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import {
  saveAdminNotes,
  saveQuoteDetails,
  saveTripPlanning,
} from '@/app/admin/actions'
import type { RoadCondition } from '@/generated/prisma/enums'
import type { QuoteEstimateSnapshot } from '@/lib/pricing'
import { parseVehicleEstimateSnapshot } from '@/lib/trip-pricing'
import { quoteStatusLabel, whatsappDigits } from '@/lib/quote-status'
import { daysSinceTripEnd, displayStatus, settlementChecklist } from '@/lib/trip-status'
import { calculateQuoteAmount } from '@/lib/quote-amount'
import { comingSoonCircuitsWithoutEmptyReturn } from '@/lib/trip-pricing'
import { validateCalculatedAmountAction } from '@/lib/quote-amount-actions'
import { quoteDraftFor } from '@/lib/quote-prep'
import { restoreAutoTextAction, resendQuoteAction, sendQuoteAction } from '@/lib/quote-prep-actions'
import { signQuoteToken } from '@/lib/quote-token'
import { SITE_URL } from '@/lib/site'
import { CopyButton } from '@/components/admin/CopyButton'
import { PrintButton } from '@/components/admin/PrintButton'
import { DeleteQuoteForm } from '@/components/admin/DeleteQuoteForm'
import { getCancellationStatus } from '@/lib/cancellation'
import { assignDriver } from '@/app/admin/(protected)/chauffeurs/actions'
import { driverAvailability, fleetLabel, quotePeriod, shortageForTrip, vehicleAvailability, type VehicleAvailability } from '@/lib/fleet-capacity'
import { flash, formAction } from '@/lib/flash'
import { archiveQuotes, markQuotesTest, saveQuotePayment, toggleBalancePaid, toggleDepositPaid, toggleDriverPaid, unarchiveQuotes, unmarkQuotesTest } from '@/app/admin/actions'
import { estimateSplit } from '@/lib/accounting'
import { getPaymentSettings, depositAmount, formatAmount } from '@/lib/payment-settings'
import { TripModificationForm } from '@/components/admin/TripModificationForm'
import { QuoteCommercialForm } from '@/components/admin/QuoteCommercialForm'
import { AssignShortcut } from '@/components/admin/AssignShortcut'
import { DossierTabs } from '@/components/admin/DossierTabs'
import { EditDisclosure } from '@/components/admin/EditDisclosure'
import { QuotePaymentForm } from '@/components/admin/QuotePaymentForm'
import { CancelPaymentForm } from '@/components/admin/CancelPaymentForm'
import { PAYMENT_KIND_LABELS, PAYMENT_METHOD_LABELS, legacyDepositAmount, type PaymentKind } from '@/lib/payments'
import { AdminDocumentUpload } from '@/components/admin/AdminDocumentUpload'
import { DOCUMENT_KIND_LABELS, formatFileSize, type DocumentKind } from '@/lib/document-kinds'
import { markDocumentsSeenAction, removeDocumentAction, toggleDocumentShareAction } from '@/lib/document-actions'
import { QuoteInteractionForm } from '@/components/admin/QuoteInteractionForm'
import { QuoteNegotiationForm } from '@/components/admin/QuoteNegotiationForm'
import { INTERACTION_CHANNEL_LABELS, INTERACTION_DIRECTION_LABELS, channelForSource, clientKey, isInteractionChannel, isInteractionDirection } from '@/lib/crm'
import { CONTACT_SOURCE_LABELS, SERVICE_TYPE_LABELS, effectiveContactSource, effectiveServiceType } from '@/lib/commercial'
import { modificationKindFor } from '@/lib/trip-modification'
import { sanityClient } from '@/lib/sanity'
import { circuitsQuery } from '@/lib/queries'
import { isDryMonth } from '@/lib/season'
import { SeasonMark } from '@/components/ui/SeasonMark'
import { checkEmailAddress, emailIssues } from '@/lib/email-check'
import { correctQuoteEmailAction } from '@/lib/email-check-actions'
import { StatusTimeline } from '@/components/admin/StatusTimeline'
import { QuoteProgrammeEditor } from '@/components/admin/QuoteProgrammeEditor'
import { loadQuoteProgramme } from '@/lib/quote-programme'
import { requestedDuration } from '@/lib/quote-programme-shared'
import { buildRequestChecklist } from '@/lib/request-checklist'
import { QuoteRequestChecklist } from '@/components/admin/QuoteRequestChecklist'
import { loadEmailHistory } from '@/lib/email-history'
import { EmailHistory } from '@/components/admin/EmailHistory'
import { getAdminLang } from '@/lib/admin-lang'
import { NextStepCard, type NextStepData } from '@/components/admin/NextStepCard'

export const dynamic = 'force-dynamic'

type Props = {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ verifier_email?: string }>
}

function parseEstimate(value: string | null): QuoteEstimateSnapshot | null {
  if (!value) return null

  try {
    const parsed = JSON.parse(value) as QuoteEstimateSnapshot

    return (parsed.version === 1 || parsed.version === 2) &&
      typeof parsed.finalPrice === 'number' &&
      typeof parsed.currency === 'string'
      ? parsed
      : null
  } catch {
    return null
  }
}

function parseVehicleEstimate(value: string | null) {
  if (!value) return null

  try {
    return parseVehicleEstimateSnapshot(JSON.parse(value))
  } catch {
    return null
  }
}

function formatMoney(value: number, currency: string) {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value)
  } catch {
    return `${value.toLocaleString('fr-FR')} ${currency}`
  }
}

function getSeason(date: Date | null) {
  if (!date) return null

  const month = date.getUTCMonth() + 1
  return isDryMonth(month) ? 'DRY' : 'RAINY'
}

function getSeasonLabel(season: string | null) {
  if (season === 'DRY') return 'Saison sèche (avril à octobre)'
  if (season === 'RAINY') return 'Saison des pluies (novembre à mars)'
  return 'Date de départ non renseignée'
}

function getRoadConditionLabel(condition: string | null) {
  if (condition === 'GOOD') return 'Bon'
  if (condition === 'MEDIUM') return 'Moyen'
  if (condition === 'DIFFICULT') return 'Difficile'
  return 'Non renseigné'
}

async function save(formData: FormData) {
  'use server'

  const id = String(formData.get('id') || '')
  const quoteDetails = String(formData.get('quoteDetails') || '')

  if (!id) return

  // Texte du devis seulement : les notes privées ont leur propre formulaire (rubrique 05)
  await saveQuoteDetails(id, quoteDetails)
  await flash('Texte du devis enregistré')
}

async function saveNotes(formData: FormData) {
  'use server'

  const id = String(formData.get('id') || '')
  if (!id) return
  await saveAdminNotes(id, String(formData.get('adminNotes') || ''))
  await flash('Notes privées enregistrées')
}

async function saveTripPlanningForm(formData: FormData) {
  'use server'

  const id = String(formData.get('id') || '')
  const roadCondition = String(formData.get('roadCondition') || '')
  const selectedDurationDays = Number(
    formData.get('selectedDurationDays'),
  )

  if (!id) return

  // Refus (sans date de départ, par exemple) : le motif s'affiche en bas de l'écran, la saisie reste
  await formAction(async () => {
    await saveTripPlanning(
      id,
      roadCondition as RoadCondition,
      selectedDurationDays,
    )
    await flash('Préparation enregistrée')
  })(formData)
}

export default async function AdminDemandeDetailPage({ params, searchParams }: Props) {
  const session = await auth()
  if (!session) redirect('/admin/login')

  const { id } = await params
  const search = (await searchParams) || {}
  const quote = await prisma.quoteRequest.findUnique({ where: { id } })

  if (!quote) notFound()
  // Adresse refusée par la messagerie du client (webhook Resend), pas encore corrigée
  const emailIssue = (await emailIssues([quote.id])).get(quote.id) || null
  // « Vérifier l'e-mail » : contrôle du format, des fautes de frappe et du domaine (DNS), sans rien envoyer
  const emailCheck = search.verifier_email ? await checkEmailAddress(quote.email, emailIssue) : null

  const isSuperAdmin = (session.user as { role?: string })?.role === 'SUPER_ADMIN'
  // Sans e-mail (dossier WhatsApp/téléphone), pas de regroupement ici : voir la fiche client.
  const otherQuotes = !quote.email ? [] : await prisma.quoteRequest.findMany({
    where: { email: quote.email, NOT: { id: quote.id } },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, reference: true, status: true, createdAt: true, circuitTitle: true },
  })
  let clientLink: string | null = null
  try {
    const lang = ['fr', 'en', 'it'].includes(quote.locale) ? quote.locale : 'fr'
    clientLink = `${SITE_URL}/${lang}/devis/${encodeURIComponent(quote.reference)}?token=${signQuoteToken(quote.id)}`
  } catch {
    clientLink = null
  }
  const timeline = [
    { label: 'Demande reçue', date: quote.createdAt, done: true },
    { label: 'Client contacté', date: quote.contactedAt, done: !!quote.contactedAt },
    { label: 'Devis envoyé', date: quote.quoteSentAt, done: !!quote.quoteSentAt },
    quote.lostAt
      ? { label: 'Demande perdue', date: quote.lostAt, done: true, lost: true }
      : { label: 'Voyage confirmé', date: quote.confirmedAt, done: !!quote.confirmedAt },
  ]
  const firstReplyHours = quote.contactedAt
    ? Math.round((quote.contactedAt.getTime() - quote.createdAt.getTime()) / 3_600_000)
    : null

  const [drivers, shortage] = await Promise.all([
    prisma.driver.findMany({
      where: { OR: [{ active: true }, ...(quote.assignedDriverId ? [{ id: quote.assignedDriverId }] : [])] },
      orderBy: [{ isTemporary: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, isTemporary: true, vehicleLabel: true, vehicleSeats: true, phone: true, active: true },
    }),
    quote.status === 'CONFIRME' ? shortageForTrip(quote.id) : Promise.resolve(null),
  ])
  const assignedDriver = drivers.find((d) => d.id === quote.assignedDriverId) || null
  // Disponibilité des chauffeurs aux dates du voyage (retour à vide compris), libres en premier.
  const period = quote.status === 'PERDU' ? null : quotePeriod(quote)
  const availability = period ? await driverAvailability(period.start, period.end, { excludeQuoteId: quote.id, extraDriverId: quote.assignedDriverId }) : null
  const freeDrivers = availability?.filter((d) => d.free && d.id !== quote.assignedDriverId) ?? []
  // Véhicules de la flotte (immatriculation + chauffeur titulaire). null : flotte pas encore enregistrée (ou migration 0024 absente).
  let fleet: VehicleAvailability[] | null = null
  try {
    if ((await prisma.fleetVehicle.count()) > 0) {
      const range = period ?? { start: new Date(), end: new Date() }
      fleet = await vehicleAvailability(range.start, range.end, { excludeQuoteId: quote.id, extraVehicleId: quote.assignedVehicleId })
    }
  } catch (error) {
    console.error('[demande] Flotte indisponible (migration 0024 ?) :', error)
  }
  const assignedUnit = fleet?.find((u) => u.id === quote.assignedVehicleId) ?? null
  const freeUnits = period && fleet ? fleet.filter((u) => u.free && u.id !== quote.assignedVehicleId) : []
  const shortDay = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
  const vehicles = await prisma.vehicleType
    .findMany({ where: { OR: [{ active: true }, ...(quote.vehicleCode ? [{ code: quote.vehicleCode }] : [])] }, orderBy: { name: 'asc' }, select: { code: true, name: true, capacity: true } })
    .catch(() => [])

  const payment = await getPaymentSettings()
  const deposit = depositAmount(quote.quoteTotalAmount, payment.depositPercent)

  const acceptance = getCancellationStatus(quote.clientAcceptedAt, quote.acceptedStartDate || quote.startDate)
  // Modifications du voyage (historique visible par l'équipe ; modification réservée au SUPER_ADMIN).
  const modifications = await prisma.quoteModification
    .findMany({ where: { quoteId: quote.id }, orderBy: { createdAt: 'desc' } })
    .catch(() => null) // table absente tant que la migration 0016 n'est pas passée
  const modificationKind = await modificationKindFor(quote)
  // Journal des échanges (null = table absente tant que la migration 0020 n'est pas passée)
  const interactions = await prisma.quoteInteraction
    .findMany({ where: { quoteId: quote.id }, orderBy: { occurredAt: 'desc' } })
    .catch(() => null)
  const customerKey = clientKey(quote)
  const lang = await getAdminLang()
  // Copies des e-mails envoyés au client pour cette demande (null = script 0029 pas encore passé)
  const sentEmails = await loadEmailHistory({ references: [quote.reference] })
  // Paiements (null = table absente tant que la migration 0021 n'est pas passée)
  const payments = await prisma.quotePayment
    .findMany({ where: { quoteId: quote.id }, orderBy: [{ paidAt: 'asc' }, { createdAt: 'asc' }] })
    .catch(() => null)
  const payCurrency = (quote.quoteCurrency || 'EUR').toUpperCase()
  // Documents (null = table absente tant que la migration 0022 n'est pas passée)
  const documents = await prisma.quoteDocument
    .findMany({ where: { quoteId: quote.id, deletedAt: null }, orderBy: { createdAt: 'desc' } })
    .catch(() => null)
  const unseenDocuments = (documents || []).filter((d) => d.source === 'CLIENT' && !d.seenAt).length
  const activePayments = (payments || []).filter((p) => !p.cancelledAt)
  const legacyDeposit = legacyDepositAmount(quote, payments || [], deposit)
  const paidTotal = activePayments.filter((p) => p.currency === payCurrency).reduce((sum, p) => sum + p.amount, 0) + legacyDeposit
  const circuitOptions = isSuperAdmin && quote.status !== 'PERDU'
    ? await sanityClient
        .fetch<{ slug: string; title: string }[]>(circuitsQuery, { locale: 'fr' })
        .then((rows) => rows.filter((row) => row.slug && row.title))
        .catch(() => [])
    : []
  const isoDay = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : '')
  // Programme personnalisé (table QuoteProgramme, script 0028) et circuits dont on peut reprendre les jours
  const [{ programme, missing: programmeTableMissing }, programmeCircuits] = await Promise.all([
    loadQuoteProgramme(quote.id),
    circuitOptions.length
      ? Promise.resolve(circuitOptions)
      : sanityClient.fetch<{ slug: string; title: string }[]>(circuitsQuery, { locale: 'fr' }).then((rows) => rows.filter((row) => row.slug && row.title)).catch(() => []),
  ])
  const programmeLang = quote.locale === 'en' || quote.locale === 'it' ? quote.locale : 'fr'
  const requestedDays = requestedDuration({ startDate: quote.startDate || quote.acceptedStartDate, endDate: quote.endDate || quote.acceptedEndDate, message: quote.message, saved: programme?.requestedDays ?? null })
  const kindLabel: Record<string, string> = { AVANT_ACCEPTATION: 'Avant acceptation', FORCE_MAJEURE: 'Force majeure', PENDANT_SEJOUR: 'Pendant le séjour (accord commun)' }
  // Horodatages : heure de Madagascar (GMT+3) + équivalent GMT. Dates de voyage : UTC.
  const mgDateTime = (d: Date) => formatTimestamp(d, 'fr')
  const datesChanged =
    !!quote.acceptedStartDate &&
    (quote.acceptedStartDate.getTime() !== quote.startDate?.getTime() ||
      (quote.acceptedEndDate?.getTime() ?? null) !== (quote.endDate?.getTime() ?? null))

  // Ventilation comptable : saisie, sinon proposée d'après l'estimation.
  const hasSplit = quote.vehicleAmount !== null || quote.driverAmount !== null || quote.fuelAmount !== null || quote.otherAmount !== null
  const proposedSplit = hasSplit ? null : estimateSplit(quote.estimateDetails)
  const splitDefault = {
    vehicle: quote.vehicleAmount ?? proposedSplit?.vehicle ?? '',
    driver: quote.driverAmount ?? proposedSplit?.driver ?? '',
    fuel: quote.fuelAmount ?? proposedSplit?.fuel ?? '',
    other: quote.otherAmount ?? (proposedSplit ? 0 : ''),
  }

  const estimate = parseEstimate(quote.estimateDetails)
  const vehicleEstimate = parseVehicleEstimate(quote.estimateDetails)
  const proposedCurrency = vehicleEstimate?.currency ?? null
  const season = getSeason(quote.startDate)

  const vehicleCost =
    typeof vehicleEstimate?.vehicleCost === 'number'
      ? vehicleEstimate.vehicleCost
      : vehicleEstimate
        ? vehicleEstimate.pricePerDay * vehicleEstimate.days * vehicleEstimate.vehicleCount
        : 0

  const driverRatePerDay =
    typeof vehicleEstimate?.driverRatePerDay === 'number'
      ? vehicleEstimate.driverRatePerDay
      : 30

  const driverCost =
    typeof vehicleEstimate?.driverCost === 'number'
      ? vehicleEstimate.driverCost
      : vehicleEstimate
        ? vehicleEstimate.days * driverRatePerDay * vehicleEstimate.vehicleCount
        : 0

  const emptyReturnDays = vehicleEstimate?.emptyReturn?.returnDays ?? 0
  const emptyReturnDestination = vehicleEstimate?.emptyReturn?.destinationLabel ?? null
  const emptyReturnVehicleCost =
    typeof vehicleEstimate?.emptyReturn?.vehicleCost === 'number'
      ? vehicleEstimate.emptyReturn.vehicleCost
      : vehicleEstimate && emptyReturnDays > 0
        ? emptyReturnDays * vehicleEstimate.pricePerDay * vehicleEstimate.vehicleCount
        : 0
  const emptyReturnDriverCost =
    typeof vehicleEstimate?.emptyReturn?.driverCost === 'number'
      ? vehicleEstimate.emptyReturn.driverCost
      : vehicleEstimate && emptyReturnDays > 0
        ? emptyReturnDays * driverRatePerDay * vehicleEstimate.vehicleCount
        : 0
  const emptyReturnTotal =
    typeof vehicleEstimate?.emptyReturn?.total === 'number'
      ? vehicleEstimate.emptyReturn.total
      : emptyReturnVehicleCost + emptyReturnDriverCost

  // ---- Résumé du voyage (bandeau en tête de fiche) ----
  const DAY_MS = 86_400_000
  const tripStart = quote.startDate || quote.acceptedStartDate
  const tripEndDate = quote.endDate || quote.acceptedEndDate
  const datesDays = tripStart && tripEndDate && tripEndDate >= tripStart
    ? Math.round((tripEndDate.getTime() - tripStart.getTime()) / DAY_MS) + 1
    : null
  const stayDays = datesDays ?? quote.selectedDurationDays ?? vehicleEstimate?.days ?? null
  const stayBasis = datesDays
    ? 'selon les dates'
    : quote.selectedDurationDays
      ? 'durée retenue dans la fiche'
      : vehicleEstimate?.durationBasis === 'programme'
        ? 'durée du programme (sans dates)'
        : vehicleEstimate ? 'estimation' : null
  const programmeRange = vehicleEstimate?.durationRange ?? null
  const currencyCode = quote.quoteCurrency || vehicleEstimate?.currency || 'EUR'
  const balanceAmount = quote.quoteTotalAmount !== null ? Math.max(quote.quoteTotalAmount - (deposit ?? 0), 0) : null
  // Encaissé : paiements enregistrés (et acompte coché avant les paiements détaillés) ; « solde reçu » coché = tout réglé
  const collectedAmount = payments === null
    ? (quote.depositPaidAt && deposit ? deposit : 0) + (quote.balancePaidAt && balanceAmount ? balanceAmount : 0)
    : quote.balancePaidAt && quote.quoteTotalAmount !== null ? Math.max(paidTotal, quote.quoteTotalAmount) : paidTotal
  const remainingAmount = quote.quoteTotalAmount !== null ? Math.max(quote.quoteTotalAmount - collectedAmount, 0) : null
  const estimateGap = vehicleEstimate && quote.quoteTotalAmount !== null && (quote.quoteCurrency || 'EUR') === vehicleEstimate.currency
    ? quote.quoteTotalAmount - vehicleEstimate.total
    : null
  // Statut affiché : « Terminé » calculé pour un voyage confirmé passé ; archivage proposé quand tout est réglé
  const shownStatus = displayStatus(quote)
  // Montant calculé par la plateforme (proposé ; enregistré seulement quand on le valide)
  const calculated = quote.status === 'PERDU' ? null : await calculateQuoteAmount(quote).catch(() => null)
  // Circuit « Bientôt » dont le retour à vide n'est pas validé : pas de montant calculé, alerte dans la rubrique Montant
  const soonWithoutReturn = (await comingSoonCircuitsWithoutEmptyReturn([quote.circuitSlug]).catch(() => [])).length > 0
  // Texte automatique du devis : réécrit à chaque affichage d'après la fiche (circuit, dates, durée, montant, programme).
  // Tant que l'équipe ne l'a pas modifié, c'est lui qui part à l'envoi (il est alors enregistré, figé).
  const beforeSending = quote.status === 'NOUVEAU' || quote.status === 'CONTACTE'
  const draft = quote.status === 'PERDU' ? null : await quoteDraftFor(quote, calculated).catch(() => null)
  const customText = quote.quoteDetails?.trim() || null
  const autoTextChanged = !!customText && !!draft && draft.trim() !== customText
  const canSendQuote = beforeSending && !!(customText || draft) && quote.quoteTotalAmount !== null
  // « Honorer la demande » : souhaits du client face à notre proposition
  const checklist = buildRequestChecklist({
    message: quote.message,
    adults: quote.adults,
    children: quote.children,
    vehicleLabel: quote.vehicleLabel,
    vehicleCount: quote.vehicleCount,
    startDate: quote.startDate || quote.acceptedStartDate,
    endDate: quote.endDate || quote.acceptedEndDate,
    requestedDays: requestedDays?.days ?? null,
    programmeDays: programme?.days.length ?? 0,
    selectedDurationDays: quote.selectedDurationDays,
    amount: quote.quoteTotalAmount !== null ? { total: quote.quoteTotalAmount, currency: quote.quoteCurrency || 'EUR' } : calculated ? { total: calculated.total, currency: calculated.currency } : null,
    checks: programme?.checks ?? {},
  })
  const openPoints = checklist.filter((i) => !i.ok).map((i) => i.label)
  const calcDiffers = !!calculated && (quote.quoteTotalAmount === null || quote.quoteTotalAmount !== calculated.total || (quote.quoteCurrency || 'EUR') !== calculated.currency)
  const settlement = settlementChecklist(quote)
  const daysSinceEnd = shownStatus.finished ? daysSinceTripEnd(quote) : null
  // Vue d'ensemble : prochaines actions calculées d'après l'état du dossier (liens vers la bonne rubrique)
  const nextActions: { label: string; href: string; tone: 'todo' | 'wait' }[] = []
  if (quote.status !== 'PERDU' && !quote.archivedAt) {
    if (quote.status === 'NOUVEAU' && !(interactions && interactions.length)) nextActions.push({ label: 'Contacter le client puis noter l’échange au journal', href: '#rubrique-echanges', tone: 'todo' })
    if (quote.quoteTotalAmount === null) nextActions.push({ label: calculated ? `Valider le montant calculé (${formatAmount(calculated.total, calculated.currency)})` : 'Saisir le montant du devis', href: '#montant', tone: 'todo' })
    if (!customText && !draft && beforeSending) nextActions.push({ label: 'Rédiger le texte du devis', href: '#devis', tone: 'todo' })
    if (canSendQuote) nextActions.push({ label: 'Envoyer le devis au client', href: '#devis', tone: 'todo' })
    if (quote.status === 'DEVIS_ENVOYE') nextActions.push({ label: `En attente de la réponse du client${quote.quoteSentAt ? ` (devis envoyé le ${formatTripDate(quote.quoteSentAt)})` : ''}`, href: '#rubrique-echanges', tone: 'wait' })
    if (quote.status === 'CONFIRME' && !quote.depositPaidAt) nextActions.push({ label: 'Enregistrer l’acompte dès réception', href: '#paiements', tone: 'todo' })
    if (quote.status === 'CONFIRME' && !assignedDriver) nextActions.push({ label: 'Affecter le chauffeur et le véhicule', href: '#affectation', tone: 'todo' })
    if (unseenDocuments > 0) nextActions.push({ label: `Consulter ${unseenDocuments} nouveau${unseenDocuments > 1 ? 'x' : ''} document${unseenDocuments > 1 ? 's' : ''} du client`, href: '#documents', tone: 'todo' })
    if (shownStatus.finished && settlement.balanceDue) nextActions.push({ label: 'Encaisser le solde', href: '#paiements', tone: 'todo' })
    if (shownStatus.finished && settlement.driverDue) nextActions.push({ label: 'Verser l’indemnité du chauffeur', href: '#rubrique-finances', tone: 'todo' })
    if (shownStatus.finished && settlement.settled) nextActions.push({ label: 'Tout est réglé : archiver le dossier', href: '#voyage-termine', tone: 'todo' })
  }
  const lastInteraction = interactions && interactions.length ? interactions[0] : null
  // Le chauffeur s'affecte une fois le devis confirmé : avant, « non affecté » n'est pas un oubli
  const driverDue = quote.status === 'CONFIRME'
  const driverPending = <span className="text-gray-500">à affecter après confirmation</span>
  const summaryWarnings = [
    !tripStart && 'date de départ non renseignée',
    quote.quoteTotalAmount === null && 'montant du devis non saisi',
    quote.status === 'CONFIRME' && !quote.assignedDriverId && 'aucun chauffeur affecté',
    quote.status === 'CONFIRME' && quote.quoteTotalAmount !== null && !quote.depositPaidAt && 'acompte non reçu',
  ].filter(Boolean) as string[]
  // Règle « sans nouvelles » (quote-expiry) : sans date ni montant, à relancer après 7 jours, Perdu après 30.
  let staleHint: string | null = null
  if (['NOUVEAU', 'CONTACTE'].includes(quote.status) && !quote.startDate && quote.quoteTotalAmount === null && !quote.archivedAt) {
    const lastNote = (interactions || []).find((i) => i.author !== EXPIRY_AUTHOR && i.author !== 'Contrôle e-mail')?.occurredAt
    const last = Math.max(quote.createdAt.getTime(), quote.updatedAt.getTime(), quote.contactedAt?.getTime() ?? 0, lastNote?.getTime() ?? 0)
    const idle = Math.floor((Date.now() - last) / 86_400_000)
    if (idle >= STALE_FOLLOW_UP_DAYS) {
      staleHint = `Sans nouvelles depuis ${idle} jours : ${emailIssue ? 'l’adresse e-mail est refusée, relancez le client par WhatsApp ou téléphone.' : 'un e-mail de relance part automatiquement (une seule fois, voir le journal).'} Sans réponse, la demande sera classée « Perdu » automatiquement le ${formatMgDate(new Date(last + STALE_LOST_DAYS * 86_400_000))}.`
    }
  }

  // « Étape en cours » : 6 étapes, une action principale ; s'il manque circuit ou dates, appeler le client.
  const T = (fr: string, en: string) => (lang === 'en' ? en : fr)
  const adminFirstName = String((session.user as { name?: string | null })?.name || '').trim().split(/\s+/)[0] || ''
  const hasCircuit = !!(quote.circuitSlug || quote.circuitTitle)
  const phoneHref = quote.phone ? `tel:${quote.phone.replace(/[^\d+]/g, '')}` : ''
  const clientLang = quote.locale === 'en' || quote.locale === 'it' ? quote.locale : 'fr'
  const clientLangName = { fr: T('français', 'French'), en: T('anglais', 'English'), it: T('italien', 'Italian') }[clientLang]
  const missingInfo = [!hasCircuit && 'circuit', !tripStart && 'dates'].filter(Boolean) as ('circuit' | 'dates')[]
  const askText = (() => {
    const both = missingInfo.length === 2
    const onlyDates = missingInfo[0] === 'dates' && !both
    if (clientLang === 'en') return `Hello ${quote.firstName}, this is Vonjy (ANABO Roadtrip) about your request ${quote.reference}. To prepare an accurate quote, could you tell me ${both ? 'your travel dates and the tour you are interested in' : onlyDates ? 'your travel dates' : 'the tour or the regions you are interested in'}?`
    if (clientLang === 'it') return `Buongiorno ${quote.firstName}, sono Vonjy (ANABO Roadtrip), a proposito della vostra richiesta ${quote.reference}. Per prepararvi un preventivo preciso, potete indicarmi ${both ? 'le vostre date e il circuito che vi interessa' : onlyDates ? 'le vostre date di viaggio' : 'il circuito o le regioni che vi interessano'}?`
    return `Bonjour ${quote.firstName}, c’est Vonjy (ANABO Roadtrip) au sujet de votre demande ${quote.reference}. Pour vous préparer un devis précis, pouvez-vous m’indiquer ${both ? 'vos dates et le circuit qui vous intéresse' : onlyDates ? 'vos dates de voyage' : 'le circuit ou les régions qui vous intéressent'} ?`
  })()
  const whatsappAsk = quote.phone ? `https://wa.me/${whatsappDigits(quote.phone)}?text=${encodeURIComponent(askText)}` : ''
  const quoteSent = !!quote.quoteSentAt || quote.status === 'DEVIS_ENVOYE' || quote.status === 'CONFIRME'
  const accepted = quote.status === 'CONFIRME' || !!quote.clientAcceptedAt
  const steps = [
    { label: T('Préciser la demande', 'Clarify the request'), done: (hasCircuit && !!tripStart) || quote.quoteTotalAmount !== null || quoteSent },
    { label: T('Chiffrer', 'Price it'), done: quote.quoteTotalAmount !== null },
    { label: T('Envoyer le devis', 'Send the quote'), done: quoteSent },
    { label: T('Accord du client', 'Client agrees'), done: accepted },
    { label: T('Acompte', 'Deposit'), done: !!quote.depositPaidAt },
    { label: T('Voyage et solde', 'Trip and balance'), done: !!shownStatus.finished && settlement.settled },
  ]
  const closed = quote.status === 'PERDU' || !!quote.archivedAt
  const firstOpen = steps.findIndex((s) => !s.done)
  const currentStep = closed ? null : firstOpen === -1 ? steps.length : firstOpen
  const callNeeded = currentStep === 0 && missingInfo.length > 0
  const nextStep: NextStepData = { steps, current: currentStep, title: '' }
  if (currentStep === null) {
    nextStep.title = quote.status === 'PERDU' ? T('Demande perdue : aucune action en attente.', 'Lost request: nothing pending.') : T('Dossier archivé : aucune action en attente.', 'Archived file: nothing pending.')
  } else if (callNeeded) {
    const who = adminFirstName ? `${adminFirstName}, ` : ''
    nextStep.title = quote.phone
      ? T(`${who}appelez ${quote.firstName} pour préciser sa demande`, `${who}call ${quote.firstName} to clarify the request`)
      : T(`${who}écrivez à ${quote.firstName} pour préciser sa demande`, `${who}write to ${quote.firstName} to clarify the request`)
    nextStep.text = T(
      `Il manque ${missingInfo.map((m) => (m === 'circuit' ? 'le circuit' : 'les dates')).join(' et ')} : sans eux, pas de montant. Un appel règle tout en quelques minutes. Langue du client : ${clientLangName}.`,
      `Missing: ${missingInfo.map((m) => (m === 'circuit' ? 'the tour' : 'the dates')).join(' and ')}. Without them, no price. A call settles it in a few minutes. Client language: ${clientLangName}.`,
    )
    nextStep.questions = [
      !hasCircuit && T('Quel circuit, ou quelles régions et envies (parcs, plages, faune…) ?', 'Which tour, or which regions and interests (parks, beaches, wildlife…)?'),
      !tripStart && T('Ses dates de départ et de retour (ou la période envisagée).', 'Departure and return dates (or the intended period).'),
      !requestedDays && !tripStart && T('Combien de jours sur place ?', 'How many days on site?'),
      T(`Confirmer les voyageurs : ${quote.adults} adulte${quote.adults > 1 ? 's' : ''}${quote.children ? `, ${quote.children} enfant${quote.children > 1 ? 's' : ''}` : ''}.`, `Confirm the travellers: ${quote.adults} adult${quote.adults > 1 ? 's' : ''}${quote.children ? `, ${quote.children} child${quote.children > 1 ? 'ren' : ''}` : ''}.`),
    ].filter(Boolean) as string[]
    nextStep.primary = quote.phone
      ? { label: T(`Appeler ${quote.firstName} · ${quote.phone}`, `Call ${quote.firstName} · ${quote.phone}`), href: phoneHref, kind: 'tel' }
      : quote.email ? { label: T(`Écrire à ${quote.firstName}`, `Email ${quote.firstName}`), href: `mailto:${quote.email}?subject=${encodeURIComponent(quote.reference)}&body=${encodeURIComponent(askText)}`, kind: 'mail' } : undefined
    nextStep.secondary = [
      ...(whatsappAsk ? [{ label: T('Pas de réponse ? Message WhatsApp prêt', 'No answer? Ready WhatsApp message'), href: whatsappAsk, kind: 'whatsapp' as const }] : []),
      { label: T('Noter l’appel au journal', 'Log the call'), href: '#rubrique-echanges' },
      { label: T('Saisir circuit et dates', 'Enter tour and dates'), href: '#modifier-voyage' },
    ]
  } else if (currentStep === 0 || currentStep === 1) {
    nextStep.title = calculated ? T(`Valider le montant calculé (${formatAmount(calculated.total, calculated.currency)})`, `Confirm the calculated price (${formatAmount(calculated.total, calculated.currency)})`) : T('Saisir le montant du devis', 'Enter the quote price')
    nextStep.text = T('Vérifiez l’estimation détaillée, puis enregistrez le montant : le texte du devis se met à jour tout seul.', 'Check the detailed estimate, then save the price: the quote text updates itself.')
    nextStep.primary = { label: T('Aller au montant', 'Go to the price'), href: '#montant' }
    nextStep.secondary = [{ label: T('Honorer la demande', 'Honour the request'), href: '#honorer' }]
  } else if (currentStep === 2) {
    nextStep.title = T('Relire et envoyer le devis', 'Review and send the quote')
    nextStep.text = openPoints.length ? T(`Encore ouvert : ${openPoints.join(', ')}. L’envoi reste possible.`, `Still open: ${openPoints.join(', ')}. You can still send.`) : T('Tous les souhaits du client sont honorés.', 'All the client’s wishes are covered.')
    nextStep.primary = { label: T('Aller au devis', 'Go to the quote'), href: '#devis' }
    nextStep.secondary = [{ label: T('Honorer la demande', 'Honour the request'), href: '#honorer' }]
  } else if (currentStep === 3) {
    nextStep.title = T(`En attente de la réponse de ${quote.firstName}`, `Waiting for ${quote.firstName}’s answer`)
    nextStep.text = quote.quoteSentAt ? T(`Devis envoyé le ${formatTripDate(quote.quoteSentAt)}. Un appel ou un message aide souvent à décider.`, `Quote sent on ${formatTripDate(quote.quoteSentAt)}. A call or a message often helps to decide.`) : undefined
    nextStep.primary = quote.phone ? { label: T(`Appeler ${quote.firstName}`, `Call ${quote.firstName}`), href: phoneHref, kind: 'tel' } : undefined
    nextStep.secondary = [
      ...(quote.phone ? [{ label: 'WhatsApp', href: `https://wa.me/${whatsappDigits(quote.phone)}`, kind: 'whatsapp' as const }] : []),
      { label: T('Noter l’échange', 'Log the exchange'), href: '#rubrique-echanges' },
    ]
  } else if (currentStep === 4) {
    nextStep.title = T('Enregistrer l’acompte dès réception', 'Record the deposit when received')
    nextStep.primary = { label: T('Aller aux paiements', 'Go to payments'), href: '#paiements' }
    nextStep.secondary = assignedDriver ? [] : [{ label: T('Affecter le chauffeur et le véhicule', 'Assign driver and vehicle'), href: '#affectation' }]
  } else if (currentStep === 5) {
    nextStep.title = shownStatus.finished ? T('Clôturer : solde et indemnité du chauffeur', 'Close: balance and driver allowance') : T(`Voyage prêt${tripStart ? ` : départ le ${formatTripDate(tripStart)}` : ''}`, `Trip ready${tripStart ? `: departure on ${formatTripDate(tripStart)}` : ''}`)
    nextStep.primary = shownStatus.finished ? { label: T('Aller aux paiements', 'Go to payments'), href: '#paiements' } : undefined
  } else {
    nextStep.title = T('Tout est réglé : vous pouvez archiver le dossier.', 'Everything is settled: you can archive the file.')
    nextStep.primary = { label: T('Archiver', 'Archive'), href: '#voyage-termine' }
  }
  const mainHrefs = new Set([nextStep.primary?.href, ...(nextStep.secondary || []).map((a) => a.href)])
  nextStep.others = nextActions.filter((a) => !mainHrefs.has(a.href))
  if (lastInteraction) nextStep.lastExchange = `${T('Dernier échange', 'Last exchange')} : ${formatTripDate(lastInteraction.occurredAt)} · ${isInteractionChannel(lastInteraction.channel) ? INTERACTION_CHANNEL_LABELS[lastInteraction.channel] : lastInteraction.channel} — « ${lastInteraction.summary.length > 110 ? `${lastInteraction.summary.slice(0, 110)}…` : lastInteraction.summary} »`

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <Link href={quote.testAt ? '/admin/demandes?vue=test' : quote.archivedAt ? '/admin/demandes?vue=archives' : '/admin/demandes'} className="text-xs font-medium text-blue-700 hover:underline print:hidden">← Demandes de devis</Link>
            <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold text-gray-900">
              {quote.firstName} {quote.lastName}
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${shownStatus.color}`}>{shownStatus.label}</span>
              {quote.archivedAt && <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-semibold text-gray-700">archivée</span>}
              {quote.testAt && <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">test</span>}
              {emailIssue && <a href="#courriel" className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">E-mail invalide</a>}
            </h1>
            <p className="mt-1 text-sm text-gray-500">Demande {quote.reference} · reçue le {formatTripDate(quote.createdAt)}</p>
            <StatusTimeline status={quote.status} finished={Boolean(shownStatus.finished)} />
            <p className="mt-2 text-sm text-gray-800">
              <strong>{quote.circuitTitle || quote.circuitSlug || 'Circuit à définir'}</strong>
              {' · '}{tripStart ? formatTripDate(tripStart) : 'départ ?'} → {tripEndDate ? formatTripDate(tripEndDate) : '?'}
              {stayDays ? ` (${stayDays} j)` : ''}
              {' · '}{quote.adults} ad.{quote.children ? ` + ${quote.children} enf.` : ''}
              {' · '}{quote.vehicleLabel || 'véhicule à choisir'}{quote.vehicleCount > 1 ? ` × ${quote.vehicleCount}` : ''}
            </p>
            <p className="mt-1 text-sm text-gray-800">
              Montant : <strong>{quote.quoteTotalAmount !== null ? formatAmount(quote.quoteTotalAmount, currencyCode) : 'non saisi'}</strong>
              {quote.quoteTotalAmount !== null && <> · reste à payer : <strong className={remainingAmount ? 'text-amber-800' : 'text-green-800'}>{formatAmount(remainingAmount ?? 0, currencyCode)}</strong></>}
              {' · '}Chauffeur : {assignedDriver ? assignedDriver.name : driverDue ? <span className="text-orange-700">non affecté<AssignShortcut href="#affectation" kind="driver" /></span> : driverPending}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 print:hidden">
            <div className="grid grid-cols-3 gap-2 text-center sm:flex sm:flex-wrap lg:justify-end">
              <a
                href={`https://wa.me/${whatsappDigits(quote.phone)}?text=${encodeURIComponent(`Bonjour ${quote.firstName}, je reviens vers vous concernant votre demande ${quote.reference}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-green-300 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-100"
              >
                WhatsApp
              </a>
              <a href={`tel:${quote.phone.replace(/[^\d+]/g, '')}`} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Appeler</a>
              <Link href={`/admin/demandes/${quote.id}?verifier_email=1#courriel`} title="Contrôle l’adresse sans envoyer aucun message" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Vérifier l’e-mail</Link>
              {quote.email && (
                <a href={`mailto:${quote.email}?subject=${encodeURIComponent(`Votre demande ${quote.reference}`)}`} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">E-mail</a>
              )}
            </div>
            <div className="hidden flex-wrap gap-2 sm:flex lg:justify-end">
              <PrintButton />
              <a href={`/admin/demandes/${quote.id}/pdf/devis`} target="_blank" rel="noopener" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Devis PDF</a>
              {quote.depositPaidAt && (
                <a href={`/admin/demandes/${quote.id}/pdf/reservation`} target="_blank" rel="noopener" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Réservation PDF</a>
              )}
              <form action={quote.archivedAt ? unarchiveQuotes : archiveQuotes}>
                <input type="hidden" name="ids" value={quote.id} />
                <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                <button type="submit" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">{quote.archivedAt ? 'Désarchiver' : 'Archiver'}</button>
              </form>
              <form action={quote.testAt ? unmarkQuotesTest : markQuotesTest}>
                <input type="hidden" name="ids" value={quote.id} />
                <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                <button type="submit" title={quote.testAt ? 'La demande redevient une vraie demande' : 'Demande d’essai : conservée, mais retirée des listes, statistiques, comptabilité et relances'} className="rounded-lg border border-purple-300 bg-white px-3 py-1.5 text-sm font-medium text-purple-800 hover:bg-purple-50">{quote.testAt ? 'Retirer des tests' : 'Classer en test'}</button>
              </form>
            </div>
            <details className="group relative sm:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700">
                Autres actions (PDF, archiver…)
                <span aria-hidden="true" className="transition group-open:rotate-180">▾</span>
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-2 [&>*]:w-full [&_button]:w-full [&_a]:block [&_a]:text-center">
                <PrintButton />
                <a href={`/admin/demandes/${quote.id}/pdf/devis`} target="_blank" rel="noopener" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Devis PDF</a>
                {quote.depositPaidAt && (
                  <a href={`/admin/demandes/${quote.id}/pdf/reservation`} target="_blank" rel="noopener" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Réservation PDF</a>
                )}
                <form action={quote.archivedAt ? unarchiveQuotes : archiveQuotes}>
                  <input type="hidden" name="ids" value={quote.id} />
                  <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                  <button type="submit" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">{quote.archivedAt ? 'Désarchiver' : 'Archiver'}</button>
                </form>
                <form action={quote.testAt ? unmarkQuotesTest : markQuotesTest}>
                  <input type="hidden" name="ids" value={quote.id} />
                  <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                  <button type="submit" title={quote.testAt ? 'La demande redevient une vraie demande' : 'Demande d’essai : conservée, mais retirée des listes, statistiques, comptabilité et relances'} className="rounded-lg border border-purple-300 bg-white px-3 py-1.5 text-sm font-medium text-purple-800 hover:bg-purple-50">{quote.testAt ? 'Retirer des tests' : 'Classer en test'}</button>
                </form>
              </div>
            </details>
          </div>
        </div>
      </header>

      {(emailIssue || emailCheck) && (
        <section id="courriel" className={`scroll-mt-20 rounded-2xl border p-4 shadow-sm print:hidden ${emailIssue || (emailCheck && emailCheck.verdict !== 'ok') ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}`}>
          {emailCheck && (
            <div className={emailIssue ? 'mb-3 border-b border-red-200 pb-3' : ''}>
              <h2 className={`text-sm font-bold ${emailCheck.verdict === 'ok' ? 'text-green-900' : 'text-red-900'}`}>
                Vérification de l’adresse {quote.email ? <span className="break-all font-normal">({quote.email})</span> : null} : {emailCheck.verdict === 'ok' ? 'valide' : emailCheck.verdict === 'unknown' ? 'non vérifiable' : 'à corriger'}
              </h2>
              <p className={`mt-1 text-sm ${emailCheck.verdict === 'ok' ? 'text-green-900' : 'text-red-900'}`}>{emailCheck.message}</p>
              <p className="mt-1 text-xs text-gray-600">Aucun message n’a été envoyé au client.</p>
            </div>
          )}
          {emailIssue && (
            <>
              <h2 className="text-sm font-bold text-red-900">E-mail invalide : le client ne reçoit pas nos e-mails</h2>
              <p className="mt-1 text-sm text-red-900">{emailIssue.summary}</p>
              <p className="mt-1 text-xs text-red-800">Signalé le {formatMgDateTime(emailIssue.at)}. Les e-mails automatiques (relance, remerciement) sont arrêtés pour cette demande.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${whatsappDigits(quote.phone)}?text=${encodeURIComponent(`Bonjour ${quote.firstName}, je n'arrive pas à vous joindre par e-mail à l'adresse ${quote.email} concernant votre demande ${quote.reference}. Pouvez-vous me confirmer votre adresse e-mail ?`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-sm font-medium text-green-800 hover:bg-green-50"
                >
                  Demander la bonne adresse par WhatsApp
                </a>
                <a href={`tel:${quote.phone.replace(/[^\d+]/g, '')}`} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">Appeler</a>
              </div>
            </>
          )}
          {(emailIssue || (emailCheck && emailCheck.verdict !== 'ok')) && (
            <form action={correctQuoteEmailAction} className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
              <input type="hidden" name="quoteId" value={quote.id} />
              <label className="flex-1 text-sm text-red-900">
                <span className="font-medium">Corriger l’adresse</span>
                <input name="email" type="email" required defaultValue={emailCheck?.suggestion || quote.email || ''} className="mt-1 block w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-gray-900" />
              </label>
              <FormSubmitButton label="Enregistrer" pendingLabel="Vérification…" className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800" />
            </form>
          )}
        </section>
      )}

      {quote.testAt && (
        <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-sm text-purple-900">
          <strong>Demande de test</strong> (classée le {formatTimestamp(quote.testAt, 'fr')}). Elle est conservée, mais
          n’apparaît plus dans les listes de travail, le tableau de bord, la comptabilité, les fiches clients ni les
          relances automatiques. Retrouvez-la dans l’onglet « Test » des demandes ; « Retirer des tests » en refait une vraie demande.
        </div>
      )}

      {quote.archivedAt && (
        <div className="rounded-xl border border-gray-300 bg-gray-50 p-4 text-sm text-gray-700">
          <strong>Demande archivée</strong> le {formatTimestamp(quote.archivedAt, 'fr')}
          {quote.archivedBy ? ` par ${quote.archivedBy}` : ''}. Elle n’apparaît plus dans les listes de travail ni dans
          les alertes ; elle redevient active si vous la désarchivez ou si le client accepte son devis.
        </div>
      )}

      <NextStepCard data={nextStep} lang={lang} />

      <DossierTabs
        initial="apercu"
        tabs={[
          { id: 'apercu', number: '01', label: 'Vue d’ensemble', badge: summaryWarnings.length || null },
          { id: 'voyage', number: '02', label: 'Voyage et devis', badge: canSendQuote || (beforeSending && !customText && !draft) ? '!' : null },
          { id: 'finances', number: '03', label: 'Paiements et comptabilité', badge: quote.quoteTotalAmount !== null && remainingAmount === 0 ? '✓' : null, tone: 'ok' },
          { id: 'documents', number: '04', label: 'Documents', badge: unseenDocuments || null },
          { id: 'echanges', number: '05', label: 'Échanges et client', badge: interactions && interactions.length ? interactions.length : null, tone: 'ok' },
          { id: 'organisation', number: '06', label: 'Organisation', badge: quote.status === 'CONFIRME' && !assignedDriver ? '!' : null },
          { id: 'administratif', number: '07', label: 'Informations administratives' },
        ]}
        panels={{
          apercu: (
            <>
              <section className="rounded-xl border-2 border-ink/20 bg-white p-5 shadow-sm" aria-labelledby="trip-summary-title">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="trip-summary-title" className="text-lg font-semibold text-gray-900">Résumé du dossier</h2>
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${shownStatus.color}`}>
                    {shownStatus.label}
                  </span>
                </div>
                {summaryWarnings.length > 0 && (
                  <p role="alert" className="mb-4 rounded-lg bg-red-50 p-2.5 text-sm font-medium text-red-800">
                    À compléter : {summaryWarnings.join(' · ')}.
                  </p>
                )}
                {staleHint && (
                  <p className="-mt-2 mb-4 rounded-lg bg-amber-50 p-2.5 text-sm text-amber-900">
                    {staleHint} <Link href="#rubrique-echanges" className="font-semibold underline">Noter une relance</Link>
                  </p>
                )}
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Séjour</p>
                    <p className="mt-1 font-semibold text-gray-900">{quote.circuitTitle || quote.circuitSlug || 'Circuit à définir'}</p>
                    <p className="mt-1 text-sm text-gray-800">
                      {tripStart ? formatTripDate(tripStart) : <span className="text-red-700">départ ?</span>}
                      {' → '}
                      {tripEndDate ? formatTripDate(tripEndDate) : <span className="text-gray-500">retour non précisé</span>}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-blue-900">
                      {stayDays ? `${stayDays} jour${stayDays > 1 ? 's' : ''}` : '—'}
                    </p>
                    {stayBasis && <p className="text-xs text-gray-500">{stayBasis}</p>}
                    {programmeRange && !datesDays && programmeRange.max > programmeRange.min && (
                      <p className="text-xs text-gray-500">Fourchette du programme : {programmeRange.min} à {programmeRange.max} jours</p>
                    )}
                    {emptyReturnDays > 0 && (
                      <p className="mt-1 text-xs text-gray-700">+ {emptyReturnDays} j de retour à vide{emptyReturnDestination ? ` (${emptyReturnDestination})` : ''}</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Voyageurs et véhicule</p>
                    <p className="mt-1 text-sm text-gray-900">{quote.adults} adulte(s){quote.children ? `, ${quote.children} enfant(s)` : ''}</p>
                    <p className="mt-1 text-sm text-gray-900">
                      {quote.vehicleLabel || quote.vehicleCode || <><span className="text-orange-700">véhicule non choisi</span><AssignShortcut href="#affectation" kind="vehicle" label="Choisir le véhicule" /></>}
                      {quote.vehicleCount > 1 ? ` × ${quote.vehicleCount}` : ''}
                    </p>
                    <p className={`mt-1 text-sm ${assignedDriver || !driverDue ? 'text-gray-900' : 'text-orange-700'}`}>
                      Chauffeur : {assignedDriver ? assignedDriver.name : driverDue ? <>non affecté<AssignShortcut href="#affectation" kind="driver" /></> : driverPending}
                      {assignedDriver && !assignedDriver.vehicleLabel && (
                        <span className="ml-2 text-xs text-orange-700">
                          véhicule non précisé
                          <AssignShortcut href={`/admin/parc?onglet=chauffeurs&modifier=${assignedDriver.id}#chauffeur-${assignedDriver.id}`} kind="vehicle" label="Préciser le véhicule du chauffeur" />
                        </span>
                      )}
                    </p>
                    {quote.clientAcceptedAt && (
                      <p className="mt-1 text-xs text-green-800">Devis accepté le {formatMgDateTime(quote.clientAcceptedAt)}</p>
                    )}
                  </div>

                  <div className="rounded-lg bg-blue-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">Montant du devis</p>
                    <p className="mt-1 text-2xl font-bold text-blue-900">
                      {quote.quoteTotalAmount !== null ? formatAmount(quote.quoteTotalAmount, currencyCode) : <span className="text-base text-red-700">non saisi</span>}
                    </p>
                    {hasSplit && quote.quoteTotalAmount !== null && (
                      <p className="text-xs text-gray-700">
                        Location {formatAmount(quote.vehicleAmount ?? 0, currencyCode)} · indemnité {formatAmount(quote.driverAmount ?? 0, currencyCode)}
                        {quote.fuelAmount ? ` · carburant ${formatAmount(quote.fuelAmount, currencyCode)}` : ''}
                        {quote.otherAmount ? ` · autres ${formatAmount(quote.otherAmount, currencyCode)}` : ''}
                      </p>
                    )}
                    {vehicleEstimate && (
                      <p className="mt-1 text-xs text-gray-600">
                        Estimation vue par le client : {formatAmount(vehicleEstimate.total, vehicleEstimate.currency)} ({vehicleEstimate.days} j)
                      </p>
                    )}
                    {estimateGap !== null && estimateGap !== 0 && (
                      <p className="mt-1 text-xs font-semibold text-amber-800">
                        Écart avec l’estimation : {estimateGap > 0 ? '+' : ''}{formatAmount(estimateGap, currencyCode)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Paiements</p>
                    <dl className="mt-1 space-y-1 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-gray-600">Acompte ({payment.depositPercent} %)</dt>
                        <dd className="text-right font-semibold text-gray-900">{deposit !== null ? formatAmount(deposit, currencyCode) : '—'}</dd>
                      </div>
                      <div className="flex justify-end">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${quote.depositPaidAt ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                          {quote.depositPaidAt ? `reçu le ${formatTripDate(quote.depositPaidAt)}` : 'en attente'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-gray-600">Solde</dt>
                        <dd className="text-right font-semibold text-gray-900">{balanceAmount !== null ? formatAmount(balanceAmount, currencyCode) : '—'}</dd>
                      </div>
                      <div className="flex justify-end">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${quote.balancePaidAt ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>
                          {quote.balancePaidAt ? `reçu le ${formatTripDate(quote.balancePaidAt)}` : 'en attente'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 border-t border-gray-200 pt-1">
                        <dt className="font-medium text-gray-700">Reste à encaisser</dt>
                        <dd className={`text-right font-bold ${remainingAmount ? 'text-amber-800' : 'text-green-800'}`}>{remainingAmount !== null ? formatAmount(remainingAmount, currencyCode) : '—'}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </section>

              {shownStatus.finished && (
                <section id="voyage-termine" className={`rounded-xl border p-5 text-sm shadow-sm ${quote.archivedAt ? 'border-gray-200 bg-gray-50' : settlement.settled ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'}`}>
                  <h2 className="text-lg font-semibold text-gray-900">Voyage terminé{daysSinceEnd !== null ? ` depuis ${daysSinceEnd} jour${daysSinceEnd > 1 ? 's' : ''}` : ''}</h2>
                  <ul className="mt-2 space-y-1">
                    <li>{settlement.balanceDue ? '⏳ Solde à encaisser (rubrique 03)' : '✅ Paiements réglés'}</li>
                    <li>{settlement.driverDue ? '⏳ Indemnité du chauffeur à verser (rubrique 03)' : '✅ Chauffeur réglé'}</li>
                  </ul>
                  {quote.archivedAt ? (
                    <p className="mt-3 text-gray-600">Dossier archivé le {formatTripDate(quote.archivedAt)}.</p>
                  ) : (
                    <form action={archiveQuotes} className="mt-3 flex flex-wrap items-center gap-3 print:hidden">
                      <input type="hidden" name="ids" value={quote.id} />
                      <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                      <button type="submit" className={`rounded-lg px-4 py-2 text-sm font-semibold ${settlement.settled ? 'bg-ink text-white hover:bg-ink-soft' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
                        Archiver ce dossier
                      </button>
                      <span className="text-xs text-gray-600">{settlement.settled ? 'Tout est réglé : archivage proposé. Le dossier reste consultable dans les archives.' : 'Vous pouvez archiver maintenant ou attendre que tout soit réglé.'}</span>
                    </form>
                  )}
                </section>
              )}

              <div className="grid gap-6 lg:grid-cols-2">
                <section id="statut" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden">
                  <h2 className="mb-1 text-lg font-semibold">Statut du dossier</h2>
                  <p className="mb-4 text-xs text-gray-500">« Devis envoyé » et « Confirmé » préviennent le client par e-mail : enregistrez d’abord le devis (02) et le montant (03). « Terminé » s’applique tout seul le lendemain du retour.</p>
                  <StatusUpdateForm quoteId={quote.id} currentStatus={quote.status} finished={shownStatus.finished} />
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                  <h2 className="mb-3 text-lg font-semibold">Suivi</h2>
                  <ol className="space-y-2.5">
                    {timeline.map((step) => (
                      <li key={step.label} className="flex items-start gap-2.5">
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            step.lost ? 'bg-red-500' : step.done ? 'bg-green-600' : 'bg-gray-300'
                          }`}
                        />
                        <div>
                          <p className={step.done ? 'font-medium text-gray-900' : 'text-gray-500'}>{step.label}</p>
                          {step.date && (
                            <p className="text-xs text-gray-500">
                              {formatTimestamp(step.date, 'fr')}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                  {firstReplyHours !== null && (
                    <p className="mt-3 border-t border-gray-100 pt-2.5 text-xs text-gray-500">
                      Première réponse : <strong>{firstReplyHours} h</strong> après réception
                    </p>
                  )}
                </section>

                {quote.status === 'CONFIRME' && (
                  <section
                    className={`rounded-xl border p-6 shadow-sm text-sm ${
                      !quote.clientAcceptedAt
                        ? 'border-gray-200 bg-white'
                        : acceptance && !acceptance.cancellable
                          ? 'border-red-200 bg-red-50'
                          : 'border-green-200 bg-green-50'
                    }`}
                  >
                    <h2 className="mb-2 text-lg font-semibold">Acceptation et annulation</h2>
                    {quote.clientAcceptedAt ? (
                      <dl className="space-y-2">
                        <div>
                          <dt className="text-xs text-gray-500">Accepté par le client (heure de Madagascar)</dt>
                          <dd className="font-medium text-gray-900">{mgDateTime(quote.clientAcceptedAt)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-gray-500">Dates acceptées</dt>
                          <dd className="text-gray-900">
                            {formatTripDate(quote.acceptedStartDate)} →{' '}
                            {formatTripDate(quote.acceptedEndDate)}
                          </dd>
                        </div>
                        {datesChanged && (
                          <p className="rounded bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">
                            Dates modifiées par rapport à la demande initiale
                          </p>
                        )}
                        {acceptance && (
                          <div>
                            <dt className="text-xs text-gray-500">Délai d&apos;annulation</dt>
                            <dd className={`font-semibold ${acceptance.cancellable ? 'text-green-800' : 'text-red-800'}`}>
                              {acceptance.cancellable
                                ? `${acceptance.daysBeforeDeparture} j avant départ — annulable`
                                : acceptance.daysBeforeDeparture !== null
                                  ? `${acceptance.daysBeforeDeparture} j avant départ — hors délai (< 15 j)`
                                  : 'Date de départ non renseignée'}
                            </dd>
                          </div>
                        )}
                      </dl>
                    ) : (
                      <p className="text-gray-500">En attente de confirmation en ligne par le client.</p>
                    )}
                  </section>
                )}

                {clientLink && (
                  <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden">
                    <h2 className="mb-1 text-lg font-semibold">Lien client</h2>
                    <p className="mb-3 text-xs text-gray-500">
                      Permet au client de consulter et confirmer son devis en ligne.
                    </p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={clientLink}
                        aria-label="Lien client"
                        className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs text-gray-700"
                      />
                      <CopyButton value={clientLink} />
                    </div>
                    <Link
                      href={clientLink.replace(SITE_URL, '')}
                      target="_blank"
                      className="mt-2 inline-block text-xs font-medium text-blue-700 hover:underline"
                    >
                      Ouvrir l&apos;aperçu client ↗
                    </Link>
                  </section>
                )}
              </div>
            </>
          ),
          voyage: (
            <>
              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold mb-4">
                  Détails de la demande
                </h2>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-gray-500">Statut actuel</dt>
                    <dd className="mt-1">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${shownStatus.color}`}>
                        {shownStatus.label}
                      </span>
                    </dd>
                  </div>

                  <div>
                    <dt className="text-gray-500">Téléphone</dt>
                    <dd className="mt-1 text-gray-900">{quote.phone}</dd>
                  </div>

                  <div>
                    <dt className="text-gray-500">Pays</dt>
                    <dd className="mt-1 text-gray-900">
                      {quote.country || '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-gray-500">Circuit</dt>
                    <dd className="mt-1 text-gray-900">
                      {quote.circuitTitle || quote.circuitSlug || '—'}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-gray-500">Dates</dt>
                    <dd className="mt-1 text-gray-900">
                      {formatTripDate(quote.startDate)}
                      {' → '}
                      {formatTripDate(quote.endDate)}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-gray-500">Voyageurs</dt>
                    <dd className="mt-1 text-gray-900">
                      {quote.adults} ad. / {quote.children} enf.
                    </dd>
                  </div>

                  {quote.vehicleCode && (
                    <div>
                      <dt className="text-gray-500">Véhicule demandé</dt>
                      <dd className="mt-1 text-gray-900">
                        {quote.vehicleLabel || quote.vehicleCode}{' '}
                        <span className="text-gray-500">
                          [{quote.vehicleCode}]
                        </span>{' '}
                        · {quote.vehicleCount} véhicule(s) ·{' '}
                        {quote.consecutiveCircuits} circuit(s) consécutif(s)
                      </dd>
                    </div>
                  )}

                  {quote.pricingMode && (
                    <div>
                      <dt className="text-gray-500">Mode demandé</dt>
                      <dd className="mt-1 text-gray-900">
                        {quote.pricingMode === 'DAILY_CAR'
                          ? 'Daily price car'
                          : 'Tour price (included vehicle)'}
                      </dd>
                    </div>
                  )}

                  {quote.pricingPackageName && (
                    <div>
                      <dt className="text-gray-500">Package demandé</dt>
                      <dd className="mt-1 text-gray-900">
                        {quote.pricingPackageName}
                      </dd>
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <dt className="text-gray-500">Message</dt>
                    <dd translate="no" className="mt-1 whitespace-pre-wrap text-gray-900">
                      {quote.message || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              {quote.status !== 'PERDU' && <QuoteRequestChecklist quoteId={quote.id} items={checklist} requested={requestedDays} tableMissing={programmeTableMissing} />}

              <section id="preparation" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="text-lg font-semibold">Préparation du voyage</h2>
                <p className="mb-3 text-xs text-gray-500">La saison est calculée d’après la date de départ ; la durée retenue sert aux calculs et au planning.</p>
                <dl className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Saison</dt><dd className="mt-1 flex items-center gap-2 font-medium text-gray-900">{season && <SeasonMark season={season} />}{getSeasonLabel(season)}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">État des routes</dt><dd className="mt-1 font-medium text-gray-900">{getRoadConditionLabel(quote.roadCondition)}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Durée indicative</dt><dd className="mt-1 font-medium text-gray-900">{quote.indicativeMinDays !== null && quote.indicativeMaxDays !== null ? `${quote.indicativeMinDays} à ${quote.indicativeMaxDays} jours` : '—'}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Durée retenue</dt><dd className="mt-1 font-semibold text-gray-900">{quote.selectedDurationDays ? `${quote.selectedDurationDays} jours` : <span className="font-normal text-amber-800">à définir</span>}</dd></div>
                </dl>
                <EditDisclosure label="Modifier la préparation">
                  <form action={saveTripPlanningForm} className="space-y-4">
                    <input type="hidden" name="id" value={quote.id} />

                    <div>
                      <label
                        htmlFor="roadCondition"
                        className="mb-2 block text-sm font-medium text-gray-900"
                      >
                        État des routes
                      </label>
                      <select
                        key={quote.roadCondition}
                        id="roadCondition"
                        name="roadCondition"
                        required
                        defaultValue={quote.roadCondition || ''}
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      >
                        <option value="" disabled>
                          Sélectionner l&apos;état des routes
                        </option>
                        <option value="GOOD">Bon</option>
                        <option value="MEDIUM">Moyen</option>
                        <option value="DIFFICULT">Difficile</option>
                      </select>
                    </div>

                    <div className="rounded-lg border border-blue-200 bg-white p-4">
                      <p className="text-sm font-medium text-gray-900">
                        Durée indicative configurée
                      </p>

                      {quote.indicativeMinDays !== null &&
                      quote.indicativeMaxDays !== null ? (
                        <p className="mt-1 text-lg font-semibold text-blue-900">
                          {quote.indicativeMinDays} à {quote.indicativeMaxDays}{' '}
                          jours
                        </p>
                      ) : (
                        <p className="mt-1 text-sm text-gray-600">
                          Aucune fourchette enregistrée pour cette combinaison.
                          Le Super admin la règle dans Parc et chauffeurs, onglet Durées et distances.
                        </p>
                      )}

                      {quote.roadCondition && (
                        <p className="mt-2 text-xs text-gray-500">
                          Conditions enregistrées :{' '}
                          {getRoadConditionLabel(quote.roadCondition)}
                        </p>
                      )}

                      <p className="mt-2 text-xs text-gray-500">
                        La fourchette indicative est mise à jour après
                        l&apos;enregistrement de l&apos;état des routes.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="selectedDurationDays"
                        className="mb-2 block text-sm font-medium text-gray-900"
                      >
                        Durée définitive retenue (en jours)
                      </label>
                      <input
                        id="selectedDurationDays"
                        name="selectedDurationDays"
                        type="number"
                        min="1"
                        max="365"
                        step="1"
                        required
                        defaultValue={quote.selectedDurationDays ?? ''}
                        placeholder="Ex. : 9"
                        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      />
                      <p className="mt-1 text-xs text-gray-500">
                        Cette durée reste libre : vous pouvez choisir une valeur
                        inférieure ou supérieure à la fourchette indicative.
                      </p>
                    </div>

                    <div className="flex justify-end">
                      <FormSubmitButton
                        label="Enregistrer la préparation du voyage"
                        pendingLabel="Enregistrement..."
                        className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                      />
                    </div>
                  </form>
                </EditDisclosure>
              </section>

              <section id="programme" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">Programme personnalisé</h2>
                  {programme && programme.days.length > 0 && (
                    <a href={`/admin/demandes/${quote.id}/pdf/programme`} target="_blank" rel="noopener" className="text-xs font-semibold text-blue-700 hover:underline">Voir le programme PDF</a>
                  )}
                </div>
                <p className="mb-3 text-xs text-gray-500">
                  Le programme jour par jour de ce client, en PDF : partez des jours d’un circuit, puis retirez, ajoutez ou déplacez des jours.
                  Le PDF reprend les dates, le parcours, les parcs et le montant détaillé (retour à vide et kilomètres compris).
                </p>
                {programmeTableMissing ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
                    Pas encore disponible : lancez d’abord le script <code>0028_quote_programme_phpmyadmin.sql</code> dans phpMyAdmin.
                  </p>
                ) : (
                  <>
                    <p className="mb-3 text-sm text-gray-800">
                      <span className="text-gray-500">Demande du client :</span>{' '}
                      {requestedDays ? <><strong>{requestedDays.days} jours</strong> <span className="text-xs text-gray-500">({requestedDays.detail})</span></> : <span className="text-amber-800">durée non précisée</span>}
                    </p>
                    {programme && programme.days.length > 0 && (
                      <p className="mb-3 rounded-lg bg-gray-50 p-3 text-gray-800">
                        <strong>{programme.title || 'Programme'}</strong> · {programme.days.length} jour{programme.days.length > 1 ? 's' : ''} ·{' '}
                        {programme.sharedWithClient ? <span className="font-semibold text-green-800">visible par le client</span> : <span className="text-gray-600">pas encore visible par le client</span>}
                        {programme.updatedAt && <span className="text-xs text-gray-500"> · modifié le {mgDateTime(programme.updatedAt)}{programme.updatedBy ? ` par ${programme.updatedBy}` : ''}</span>}
                      </p>
                    )}
                    <EditDisclosure label={programme && programme.days.length ? 'Modifier le programme' : 'Préparer le programme'} kind={programme && programme.days.length ? 'edit' : 'add'}>
                      <QuoteProgrammeEditor
                        quoteId={quote.id}
                        lang={programmeLang}
                        circuits={programmeCircuits}
                        defaultCircuit={quote.circuitSlug}
                        startDate={isoDay(quote.startDate || quote.acceptedStartDate) || null}
                        initial={programme}
                        requested={requestedDays}
                      />
                    </EditDisclosure>
                  </>
                )}
              </section>

              <details className="group rounded-xl border border-gray-200 bg-white shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-6 py-4 text-sm [&::-webkit-details-marker]:hidden">
                  <span className="text-lg font-semibold text-gray-900">Estimation détaillée et carburant</span>
                  <span className="text-xs font-medium text-blue-700"><span className="group-open:hidden">Afficher</span><span className="hidden group-open:inline">Masquer</span></span>
                </summary>
                <div className="space-y-4 p-4 pt-0">
                  {vehicleEstimate && (
                    <section className="rounded-xl border border-green-200 bg-green-50 p-6 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-semibold text-green-950">
                            Estimation indicative reçue (véhicule, chauffeur &amp; retour à vide)
                          </h2>
                          <p className="mt-1 text-sm text-green-800">
                            Calculée côté serveur le{' '}
                            {formatMgDateTime(vehicleEstimate.calculatedAt)} (GMT+3)
                          </p>
                        </div>
                        <p className="text-2xl font-bold text-green-950">
                          {formatMoney(vehicleEstimate.total, vehicleEstimate.currency)}
                        </p>
                      </div>

                      {vehicleEstimate.promotion && (
                        <div className="mt-3 rounded-lg border border-accent/30 bg-white p-3 text-sm">
                          <p className="font-semibold text-accent">
                            Tarif spécial « {vehicleEstimate.promotion.title} » : {formatMoney(vehicleEstimate.promotion.specialTotal, vehicleEstimate.currency)}
                            <span className="ml-2 font-normal text-gray-500 line-through">{formatMoney(vehicleEstimate.promotion.normalTotal, vehicleEstimate.currency)}</span>
                          </p>
                          <p className="mt-1 text-xs text-gray-600">
                            {vehicleEstimate.promotion.basis === 'rate' ? 'Calculé avec le tarif promotionnel par jour du véhicule.' : 'Calculé avec le pourcentage interne de la promotion.'}{' '}
                            {vehicleEstimate.promotion.eligible === true
                              ? 'Départ dans la période de l’offre.'
                              : vehicleEstimate.promotion.eligible === false
                                ? 'Départ hors période de l’offre : tarif normal sauf geste commercial.'
                                : 'Pas de date de départ : éligibilité à vérifier.'}
                          </p>
                        </div>
                      )}

                      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-green-800">Véhicule</dt>
                          <dd className="mt-1 font-medium text-green-950">
                            {vehicleEstimate.vehicleName} [{vehicleEstimate.vehicleCode}]
                            · {vehicleEstimate.capacity} pers. · {vehicleEstimate.vehicleCount} véhicule(s)
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">Tarifs journaliers</dt>
                          <dd className="mt-1 font-medium text-green-950">
                            Véhicule : {formatMoney(vehicleEstimate.pricePerDay, vehicleEstimate.currency)} / j · Chauffeur : {formatMoney(driverRatePerDay, vehicleEstimate.currency)} / j
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">Location véhicule ({vehicleEstimate.days} j)</dt>
                          <dd className="mt-1 font-semibold text-green-950">
                            {formatMoney(vehicleCost, vehicleEstimate.currency)}
                            <span className="block text-xs font-normal text-green-800">
                              {formatMoney(vehicleEstimate.pricePerDay, vehicleEstimate.currency)} × {vehicleEstimate.days} j × {vehicleEstimate.vehicleCount} véhicule(s)
                            </span>
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">Indemnité chauffeur ({vehicleEstimate.days} j)</dt>
                          <dd className="mt-1 font-semibold text-green-950">
                            {formatMoney(driverCost, vehicleEstimate.currency)}
                            <span className="block text-xs font-normal text-green-800">
                              {formatMoney(driverRatePerDay, vehicleEstimate.currency)} × {vehicleEstimate.days} j × {vehicleEstimate.vehicleCount} véhicule(s)
                            </span>
                          </dd>
                        </div>

                        <div className="sm:col-span-2 rounded-lg border border-green-200 bg-white/80 p-3">
                          <dt className="font-medium text-green-900">
                            Retour à vide Antananarivo
                            {emptyReturnDestination ? ` — ${emptyReturnDestination}` : ''}
                            {' '}({emptyReturnDays} j)
                          </dt>
                          {emptyReturnDays > 0 ? (
                            <dd className="mt-1.5 space-y-1 text-green-950">
                              <p className="font-semibold">
                                Total retour à vide : {formatMoney(emptyReturnTotal, vehicleEstimate.currency)}
                              </p>
                              <p className="text-xs text-green-800">
                                Véhicule ({emptyReturnDays} j) : {formatMoney(emptyReturnVehicleCost, vehicleEstimate.currency)} · Chauffeur ({emptyReturnDays} j) : {formatMoney(emptyReturnDriverCost, vehicleEstimate.currency)}
                              </p>
                              {vehicleEstimate.emptyReturn?.vehicleFerryNotIncluded && (
                                <p className="text-xs font-semibold text-amber-800">
                                  Véhicule embarqué vers Nosy Be : frais de bac du véhicule (Ankify ↔ Nosy Be) à ajouter au devis.
                                </p>
                              )}
                            </dd>
                          ) : (
                            <dd className="mt-1 text-xs text-green-800">
                              Aucun jour de retour à vide appliqué (0 j — {formatMoney(0, vehicleEstimate.currency)}).
                            </dd>
                          )}
                        </div>
                      </dl>

                      {vehicleEstimate.indicativeOnly && (
                        <p className="mt-3 text-sm text-green-800">
                          Tarif indicatif : confirmer disponibilité et saison.
                        </p>
                      )}
                      <div className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                        {vehicleEstimate.fuelEstimate ? (
                          <p className="font-semibold">
                            ⛽ Carburant : {formatMoney(vehicleEstimate.fuelEstimate.totalCostMGA, 'MGA')} (environ {vehicleEstimate.fuelEstimate.estimatedLitres} L pour {vehicleEstimate.fuelEstimate.totalDistanceKm} km, {vehicleEstimate.fuelEstimate.vehicleCount} véhicule(s))
                            {vehicleEstimate.fuelIncluded ? ` · compris dans le total : ${formatMoney(vehicleEstimate.fuelCost ?? 0, vehicleEstimate.currency)}` : ' · pas encore ajouté au total (taux « 1 € = … Ar » manquant dans Parc et chauffeurs)'}
                          </p>
                        ) : (
                          <p className="font-semibold">⛽ Carburant à calculer à la main : distance du circuit inconnue.</p>
                        )}
                        <p className="mt-1">Droits d&apos;accès aux visites et entrées de parcs : à la charge du client.</p>
                      </div>
                    </section>
                  )}

                  {estimate && (
                    <section className="rounded-xl border border-green-200 bg-green-50 p-6 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="text-lg font-semibold text-green-950">
                            Estimation indicative reçue
                          </h2>
                          <p className="mt-1 text-sm text-green-800">
                            Calculée côté serveur le{' '}
                            {formatMgDateTime(estimate.calculatedAt)} (GMT+3)
                          </p>
                        </div>

                        <p className="text-2xl font-bold text-green-950">
                          {formatMoney(estimate.finalPrice, estimate.currency)}
                        </p>
                      </div>

                      <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
                        <div>
                          <dt className="text-green-800">Voyageurs</dt>
                          <dd className="mt-1 font-medium text-gray-900">
                            {estimate.adults} adulte(s), {estimate.children} enfant(s)
                            {' — '}
                            {estimate.people} au total
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">Durée et demandes</dt>
                          <dd className="mt-1 font-medium text-gray-900">
                            {estimate.days} jour(s), {estimate.consecutiveCircuits}{' '}
                            circuit(s) consécutif(s), {estimate.vehicleCount}{' '}
                            véhicule(s) demandé(s)
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">
                            {estimate.pricingMode === 'TOUR_INCLUDED'
                              ? 'Prix global du circuit (véhicule inclus)'
                              : 'Base historique'}
                          </dt>
                          <dd className="mt-1 font-medium text-gray-900">
                            {estimate.pricingMode === 'TOUR_INCLUDED'
                              ? formatMoney(estimate.baseTotal, estimate.currency)
                              : `${formatMoney(estimate.basePricePerPerson, estimate.currency)} × ${estimate.people} = ${formatMoney(estimate.baseTotal, estimate.currency)}`}
                          </dd>
                        </div>

                        {estimate.vehicle && (
                          <div>
                            <dt className="text-green-800">Location véhicule</dt>
                            <dd className="mt-1 font-medium text-gray-900">
                              {estimate.vehicle.label} [tarif {estimate.vehicle.code}
                              {estimate.vehicle.matchedOptionCode !==
                              estimate.vehicle.code
                                ? ` · option locale ${estimate.vehicle.matchedOptionCode}`
                                : ''}]
                              {' — '}
                              {estimate.vehicle.capacity} places,{' '}
                              {estimate.vehicle.vehiclesCharged} facturé(s),{' '}
                              {formatMoney(estimate.vehicle.total, estimate.currency)}
                              {estimate.vehicle.indicativeOnly
                                ? ' · tarif indicatif'
                                : ''}
                            </dd>
                          </div>
                        )}

                        {estimate.package && (
                          <div className="sm:col-span-2">
                            <dt className="text-green-800">
                              Package : {estimate.package.name}
                            </dt>
                            <dd className="mt-1 space-y-1 font-medium text-gray-900">
                              {estimate.package.items.map((item) => (
                                <p key={item.code}>
                                  {item.name} —{' '}
                                  {formatMoney(item.unitPrice, estimate.currency)} ×{' '}
                                  {item.quantity} ={' '}
                                  {formatMoney(item.total, estimate.currency)}
                                </p>
                              ))}
                              <p>
                                Total package :{' '}
                                {formatMoney(
                                  estimate.package.total,
                                  estimate.currency,
                                )}
                              </p>
                            </dd>
                          </div>
                        )}

                        <div>
                          <dt className="text-green-800">Sous-total</dt>
                          <dd className="mt-1 font-medium text-gray-900">
                            {formatMoney(estimate.subtotal, estimate.currency)}
                          </dd>
                        </div>

                        <div>
                          <dt className="text-green-800">Réductions appliquées</dt>
                          <dd className="mt-1 font-medium text-gray-900">
                            {estimate.discounts.multiplex.percentage > 0
                              ? `Multiplex −${estimate.discounts.multiplex.percentage}% (${formatMoney(estimate.discounts.multiplex.amount, estimate.currency)})`
                              : 'Multiplex : aucune'}
                            <br />
                            {estimate.discounts.fleet.percentage > 0
                              ? `Flotte −${estimate.discounts.fleet.percentage}% (${formatMoney(estimate.discounts.fleet.amount, estimate.currency)})`
                              : 'Flotte : aucune'}
                          </dd>
                        </div>
                      </dl>

                      <p className="mt-4 border-t border-green-200 pt-3 text-xs text-green-900">
                        Le devis peut être ajusté selon les disponibilités, la saison
                        et les échanges avec le client.
                      </p>
                    </section>
                  )}
                </div>
              </details>

              {!estimate && quote.circuitSlug === 'sur-mesure' && (
                <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
                  <h2 className="font-semibold">
                    Aucune estimation automatique enregistrée
                  </h2>
                  <p className="mt-1">
                    Vérifiez que le circuit « sur-mesure » possède un tarif et
                    que la clé du véhicule sélectionné correspond à une clé ou
                    à un alias configuré dans Parc et chauffeurs.
                  </p>
                </section>
              )}

              <section id="negociation" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm" aria-labelledby="negotiation-title">
                <h2 id="negotiation-title" className="mb-1 text-lg font-semibold">Négociation</h2>
                <p className="mb-4 text-xs text-gray-500">Prix proposé au client et remise éventuelle, avec son motif. Le montant final se règle dans la rubrique 03 (montant du devis).</p>
                {quote.proposedAmount !== null ? (
                <dl className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Prix proposé</dt><dd className="mt-1 font-semibold text-gray-900">{formatAmount(quote.proposedAmount, payCurrency)}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Remise</dt><dd className="mt-1 font-semibold text-gray-900">{quote.discountAmount ? formatAmount(quote.discountAmount, payCurrency) : '—'}</dd>{quote.discountReason && <dd className="text-xs text-gray-600">{quote.discountReason}</dd>}</div>
                  <div className="rounded-lg bg-accent/10 p-3"><dt className="text-xs text-gray-500">Après remise</dt><dd className="mt-1 font-bold text-accent">{formatAmount(Math.max(0, quote.proposedAmount - (quote.discountAmount ?? 0)), payCurrency)}</dd></div>
                </dl>
              ) : (
                <p className="text-gray-500">Aucune négociation enregistrée.</p>
              )}
              <EditDisclosure label={quote.proposedAmount !== null ? 'Modifier la négociation' : 'Saisir une négociation'} kind={quote.proposedAmount !== null ? 'edit' : 'add'}>
                <QuoteNegotiationForm
                    quoteId={quote.id}
                    currency={(quote.quoteCurrency || 'EUR').toUpperCase()}
                    proposedAmount={quote.proposedAmount}
                    discountAmount={quote.discountAmount}
                    discountReason={quote.discountReason}
                    quoteTotalAmount={quote.quoteTotalAmount}
                  />
              </EditDisclosure>
              </section>

              <section id="devis" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold">Devis rédigé</h2>
                  <a href={`/admin/demandes/${quote.id}/pdf/devis`} target="_blank" rel="noopener" className="text-xs font-semibold text-blue-700 hover:underline print:hidden">Voir le devis PDF</a>
                </div>
                <p className="mb-3 text-xs text-gray-500">Texte envoyé au client avec son devis (PDF et page de suivi). Il se rédige tout seul d’après la fiche ; vous pouvez le modifier à tout moment.</p>
                {customText ? (
                  <div className={`rounded-lg border p-4 ${beforeSending ? 'border-amber-200 bg-amber-50/60' : 'border-gray-200 bg-gray-50'}`}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-700">{beforeSending ? 'Texte modifié par l’équipe · ne se met plus à jour tout seul' : 'Texte envoyé au client'}</p>
                    <div translate="no" className="max-h-72 overflow-y-auto whitespace-pre-wrap text-gray-800 print:max-h-none">{customText}</div>
                    {autoTextChanged && quote.status !== 'PERDU' && (
                      <form action={restoreAutoTextAction} className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-white p-3 print:hidden">
                        <input type="hidden" name="quoteId" value={quote.id} />
                        <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}#devis`} />
                        <span className="flex-1 text-xs text-amber-900">La fiche a changé depuis ce texte (circuit, dates, durée, montant ou programme) : le texte automatique est différent.</span>
                        <FormSubmitButton label={beforeSending ? 'Reprendre le texte automatique' : 'Remplacer par le texte automatique à jour'} pendingLabel="…" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-60" />
                      </form>
                    )}
                  </div>
                ) : draft ? (
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-blue-900">Texte rédigé automatiquement · se met à jour à chaque modification de la fiche</p>
                    <div translate="no" className="max-h-72 overflow-y-auto whitespace-pre-wrap text-gray-800">{draft}</div>
                  </div>
                ) : (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Devis pas encore rédigé.</p>
                )}
                {beforeSending && !canSendQuote && quote.quoteTotalAmount === null && (customText || draft) && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 print:hidden">Pour envoyer le devis, validez d’abord le montant (rubrique 03 Paiements et comptabilité).</p>
                )}
                {canSendQuote && openPoints.length > 0 && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 print:hidden">
                    Points de la demande encore ouverts : <strong>{openPoints.join(', ')}</strong>. <a href="#honorer" className="font-semibold underline">Vérifier</a> avant d’envoyer (l’envoi reste possible).
                  </p>
                )}
                {canSendQuote && (
                  <form action={sendQuoteAction} className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-3 print:hidden">
                    <input type="hidden" name="quoteId" value={quote.id} />
                    <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                    <FormSubmitButton label="Valider et envoyer le devis au client" pendingLabel="Envoi…" className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60" />
                    <span className="text-xs text-green-900">Texte et montant prêts{customText ? '' : ' : le texte automatique ci-dessus est enregistré tel quel à l’envoi'}. Le client reçoit son lien et le devis PDF{quote.email ? ' par e-mail' : ' (sans e-mail : partagez le lien client par WhatsApp)'}.</span>
                  </form>
                )}
                {quote.status === 'DEVIS_ENVOYE' && (
                  <form action={resendQuoteAction} className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-blue-200 bg-blue-50 p-3 print:hidden">
                    <input type="hidden" name="quoteId" value={quote.id} />
                    <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}#devis`} />
                    <FormSubmitButton label="Renvoyer le devis au client" pendingLabel="Envoi…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
                    <span className="flex-1 text-xs text-blue-950">
                      Après une correction (montant, dates, texte ou adresse e-mail) : le client reçoit le même lien et le devis PDF à jour.
                      {autoTextChanged && <strong className="mt-1 block text-amber-900">Le texte ci-dessus ne correspond plus à la fiche : mettez-le à jour avant de renvoyer.</strong>}
                    </span>
                  </form>
                )}
                <EditDisclosure label={customText || draft ? 'Modifier le texte du devis' : 'Rédiger le devis'} open={!customText && !draft && quote.status !== 'PERDU'}>
                  <form action={save} className="space-y-3">
                    <input type="hidden" name="id" value={quote.id} />
                    <label htmlFor="quote-details" className="block text-sm font-medium text-gray-700">Texte du devis</label>
                    <textarea
                      id="quote-details"
                      name="quoteDetails"
                      defaultValue={customText || draft || ''}
                      rows={14}
                      maxLength={20000}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      placeholder="Contenu du devis envoyé au client..."
                    />
                    <div className="flex justify-end">
                      <FormSubmitButton label="Enregistrer mon texte" pendingLabel="Enregistrement..." className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-60" />
                    </div>
                  </form>
                </EditDisclosure>
              </section>
            </>
          ),
          finances: (
            <>
              <section id="montant" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="text-lg font-semibold">Montant du devis</h2>
                <p className="mb-3 text-xs text-gray-500">Le seul endroit où se règle le montant total : il sert à l’acompte, aux reçus, aux PDF et à la comptabilité.</p>
                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                  <div className="col-span-2 rounded-lg bg-blue-50 p-3 lg:col-span-1"><dt className="text-xs text-blue-900">Montant total</dt><dd className="mt-1 text-xl font-bold text-blue-900">{quote.quoteTotalAmount !== null ? formatAmount(quote.quoteTotalAmount, currencyCode) : <span className="text-base text-red-700">non saisi</span>}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Location véhicule</dt><dd className="mt-1 font-semibold text-gray-900">{hasSplit ? formatAmount(quote.vehicleAmount ?? 0, currencyCode) : '—'}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Indemnité chauffeur</dt><dd className="mt-1 font-semibold text-gray-900">{hasSplit ? formatAmount(quote.driverAmount ?? 0, currencyCode) : '—'}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Carburant</dt><dd className="mt-1 font-semibold text-gray-900">{hasSplit ? formatAmount(quote.fuelAmount ?? 0, currencyCode) : '—'}</dd></div>
                  <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Autres frais</dt><dd className="mt-1 font-semibold text-gray-900">{hasSplit ? formatAmount(quote.otherAmount ?? 0, currencyCode) : '—'}</dd></div>
                </dl>
                <p className="mt-3 text-gray-700">
                  {deposit !== null
                    ? <>Acompte demandé ({payment.depositPercent} %) : <strong>{formatAmount(deposit, quote.quoteCurrency)}</strong> · solde : <strong>{formatAmount(Math.max((quote.quoteTotalAmount ?? 0) - deposit, 0), quote.quoteCurrency)}</strong></>
                    : 'Renseignez le montant total pour calculer l’acompte.'}
                  <span className="block text-xs text-gray-500">{payment.method} · {payment.phoneNumber}{payment.accountHolder ? ` · ${payment.accountHolder}` : ' · titulaire à préciser'}</span>
                </p>
              {soonWithoutReturn && (
                <p className="mt-4 rounded-lg border border-violet-200 bg-violet-50 p-3 text-sm text-violet-950">
                  Circuit « Bientôt » : retour à vide pas encore validé, donc aucun montant calculé n’est proposé (une estimation faite avant le 24/12/2026 l’ignorait). Calculez le montant à la main, retour à vide compris, ou ajoutez ce circuit à une règle dans Parc et chauffeurs &gt; Retours à vide, avec sa distance.
                </p>
              )}
              {calculated && calcDiffers && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm text-blue-950">
                    Montant calculé par la plateforme : <strong className="text-lg">{formatAmount(calculated.total, calculated.currency)}</strong>
                    {calculated.promotion && <span className="ml-2 text-xs text-gray-600 line-through">{formatAmount(calculated.promotion.normalTotal, calculated.currency)}</span>}
                  </p>
                  <p className="mt-1 text-xs text-blue-900">
                    {calculated.basis} · location {formatAmount(calculated.vehicle, calculated.currency)} · indemnité {formatAmount(calculated.driver, calculated.currency)}
                    {calculated.fuel > 0 ? ` · carburant ${formatAmount(calculated.fuel, calculated.currency)}` : ''}
                    {calculated.recalculated ? ' · recalculé avec la durée et le véhicule actuels de la fiche' : ' · estimation de la demande'}
                  </p>
                  {calculated.fuelDetail && (
                    <p className="mt-1 text-xs text-blue-900">
                      Carburant : {calculated.fuelDetail.distanceKm.toLocaleString('fr-FR')} km (circuit + retour à vide + 200 km de visites) · {calculated.fuelDetail.litres.toLocaleString('fr-FR')} L · {formatAmount(calculated.fuelDetail.costMGA, 'MGA')}
                      {calculated.fuelDetail.mgaPerEur ? ` · 1 € = ${calculated.fuelDetail.mgaPerEur.toLocaleString('fr-FR')} Ar` : ''}
                    </p>
                  )}
                  {calculated.fuelMissing === 'rate' && (
                    <p className="mt-1 text-xs font-semibold text-amber-800">Carburant non compris : réglez le taux « 1 € = … Ar » dans Parc et chauffeurs (super admin).</p>
                  )}
                  {calculated.fuelMissing === 'distance' && (
                    <p className="mt-1 text-xs font-semibold text-amber-800">Carburant non compris : distance du circuit inconnue (sur mesure). Saisissez-le à la main dans la ventilation.</p>
                  )}
                  {quote.quoteTotalAmount !== null && (
                    <p className="mt-1 text-xs font-semibold text-amber-800">
                      Différent du montant enregistré ({formatAmount(quote.quoteTotalAmount, currencyCode)}) : validez le montant calculé ou gardez le vôtre (remise, sur mesure, extras…).
                    </p>
                  )}
                  <form action={validateCalculatedAmountAction} className="mt-3 print:hidden">
                    <input type="hidden" name="quoteId" value={quote.id} />
                    <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}#montant`} />
                    <FormSubmitButton label={quote.quoteTotalAmount === null ? 'Valider ce montant' : 'Remplacer par le montant calculé'} pendingLabel="Validation…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
                  </form>
                </div>
              )}
              {calculated && !calcDiffers && (
                <p className="mt-3 text-xs font-medium text-green-800">✓ Montant conforme au calcul de la plateforme ({calculated.basis}).</p>
              )}
              {!calculated && quote.status !== 'PERDU' && quote.quoteTotalAmount === null && (
                <p className="mt-3 text-xs text-gray-600">Calcul automatique indisponible : choisissez le véhicule (rubrique 06) et la durée (rubrique 02), ou saisissez le montant à la main (sur mesure, transfert…).</p>
              )}

                {estimateGap !== null && estimateGap !== 0 && <p className="mt-1 text-xs font-semibold text-amber-800">Écart avec l’estimation vue par le client : {estimateGap > 0 ? '+' : ''}{formatAmount(estimateGap, currencyCode)}</p>}
                <EditDisclosure label={quote.quoteTotalAmount !== null ? 'Modifier le montant et la ventilation' : 'Saisir le montant'} open={quote.quoteTotalAmount === null && !calculated && quote.status !== 'PERDU'}>
                  <form action={saveQuotePayment} className="space-y-2 print:hidden">
                      <input type="hidden" name="quoteId" value={quote.id} />
                      {!hasSplit && proposedSplit && (
                        <p className="rounded-lg bg-white/80 p-2 text-xs text-gray-600">
                          Ventilation proposée d’après l’estimation (retours à vide compris) : vérifiez puis enregistrez.
                        </p>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs font-medium text-gray-700">
                          Location véhicule
                          <input name="vehicleAmount" type="number" min={0} step={1} defaultValue={splitDefault.vehicle}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm" />
                        </label>
                        <label className="text-xs font-medium text-gray-700">
                          Indemnité chauffeur
                          <input name="driverAmount" type="number" min={0} step={1} defaultValue={splitDefault.driver}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm" />
                        </label>
                        <label className="text-xs font-medium text-gray-700">
                          Carburant
                          <input name="fuelAmount" type="number" min={0} step={1} defaultValue={splitDefault.fuel}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm" />
                        </label>
                        <label className="text-xs font-medium text-gray-700">
                          Autres frais <span className="font-normal text-gray-500">(bac, extras…)</span>
                          <input name="otherAmount" type="number" min={0} step={1} defaultValue={splitDefault.other}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm" />
                        </label>
                        <label className="text-xs font-medium text-gray-700">
                          Devise
                          <select key={quote.quoteCurrency} name="quoteCurrency" defaultValue={quote.quoteCurrency || proposedCurrency || 'EUR'}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm">
                            <option value="EUR">EUR</option>
                            <option value="MGA">MGA</option>
                            <option value="USD">USD</option>
                          </select>
                        </label>
                      </div>
                      <details className="text-xs text-gray-600" open={!hasSplit && !proposedSplit && quote.quoteTotalAmount !== null}>
                        <summary className="cursor-pointer">Saisir seulement un total, sans ventilation</summary>
                        <label className="mt-1 block font-medium text-gray-700">
                          Montant total du devis
                          <input name="quoteTotalAmount" type="number" min={0} step={1} defaultValue={quote.quoteTotalAmount ?? ''}
                            className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm" />
                        </label>
                        <span className="mt-1 block text-gray-500">Utilisé uniquement si les quatre parts ci-dessus sont vides.</span>
                      </details>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-700">
                          Total : <strong>{quote.quoteTotalAmount !== null ? formatAmount(quote.quoteTotalAmount, quote.quoteCurrency) : 'non saisi'}</strong>
                          {quote.quoteTotalAmount !== null && !hasSplit && <span className="text-amber-700"> · non ventilé</span>}
                        </p>
                        <FormSubmitButton label="Enregistrer" pendingLabel="…" className="rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60" />
                      </div>
                    </form>
                </EditDisclosure>
              </section>

              <section id="paiements" className="scroll-mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden" aria-labelledby="payments-title">
                <h2 id="payments-title" className="mb-1 text-lg font-semibold">Paiements et reçus</h2>
                <p className="mb-4 text-xs text-gray-500">Chaque versement reçoit un reçu numéroté (PDF). « Acompte reçu » et « Solde reçu » se cochent tout seuls quand les montants sont atteints.</p>
                {payments === null ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Paiements indisponibles : exécutez le script 0021_quote_payments_phpmyadmin.sql.</p>
                ) : (
                  <>
                    {typeof quote.quoteTotalAmount === 'number' && (
                      <dl className="mb-4 grid gap-2 sm:grid-cols-2">
                        {[
                          ['Payé', formatAmount(paidTotal, payCurrency)],
                          ['Reste à payer', formatAmount(Math.max(0, quote.quoteTotalAmount - paidTotal), payCurrency)],
                        ].map(([label, value], i) => (
                          <div key={label} className={`rounded-lg p-3 ${i === 1 ? 'bg-accent/10' : 'bg-gray-50'}`}>
                            <dt className="text-xs text-gray-500">{label}</dt>
                            <dd className={`text-base font-bold ${i === 1 ? 'text-accent' : 'text-gray-900'}`}>{value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    {legacyDeposit > 0 && (
                      <p className="mb-3 rounded-lg bg-blue-50 p-2.5 text-xs text-blue-900">
                        Acompte coché le {formatTripDate(quote.depositPaidAt)} avant les paiements détaillés : {formatAmount(legacyDeposit, payCurrency)} compté comme payé (sans reçu numéroté).
                      </p>
                    )}
                    {payments.length > 0 && (
                      <ul className="mb-5 divide-y divide-gray-100 rounded-lg border border-gray-100">
                        {payments.map((p) => (
                          <li key={p.id} className={`flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 ${p.cancelledAt ? 'bg-gray-50 text-gray-500' : ''}`}>
                            <div className="min-w-0">
                              <p className={`font-semibold ${p.cancelledAt ? 'line-through' : 'text-gray-900'}`}>
                                {formatAmount(p.amount, p.currency)}
                                {p.receivedAmount && p.receivedCurrency ? <span className="font-normal text-gray-500"> (encaissé {formatAmount(p.receivedAmount, p.receivedCurrency)})</span> : null}
                                <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">{PAYMENT_KIND_LABELS[p.kind as PaymentKind] || p.kind}</span>
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatTripDate(p.paidAt)} · {PAYMENT_METHOD_LABELS[p.method] || p.method}{p.reference ? ` · réf. ${p.reference}` : ''} · {p.receiptNumber} · par {p.createdBy}
                              </p>
                              {p.note && <p className="text-xs text-gray-600">{p.note}</p>}
                              {p.cancelledAt && <p className="text-xs text-red-700">Annulé le {formatTripDate(p.cancelledAt)} par {p.cancelledBy} : {p.cancelReason}</p>}
                            </div>
                            <div className="text-right">
                              <a href={`/admin/demandes/${quote.id}/pdf/recu?paiement=${p.id}`} target="_blank" rel="noopener" className="text-xs font-semibold text-blue-700 hover:underline">Reçu PDF</a>
                              {isSuperAdmin && !p.cancelledAt && <CancelPaymentForm paymentId={p.id} receiptNumber={p.receiptNumber} />}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <EditDisclosure label="Enregistrer un paiement" kind="add">
                <QuotePaymentForm
                        quoteId={quote.id}
                        currency={payCurrency}
                        hasEmail={!!quote.email}
                        suggestedKind={quote.depositPaidAt || (deposit !== null && paidTotal >= deposit) ? 'SOLDE' : 'ACOMPTE'}
                        suggestedAmount={
                          typeof quote.quoteTotalAmount === 'number'
                            ? quote.depositPaidAt || (deposit !== null && paidTotal >= deposit)
                              ? Math.max(0, quote.quoteTotalAmount - paidTotal) || null
                              : deposit !== null ? Math.max(0, deposit - paidTotal) || null : null
                            : null
                        }
                      />
              </EditDisclosure>
                  </>
                )}
              </section>

              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="mb-3 text-lg font-semibold">Indemnité du chauffeur</h2>
                {assignedDriver ? <p className="mb-2 text-gray-700">Chauffeur : {assignedDriver.name}</p> : <p className="mb-2 text-orange-700">Aucun chauffeur affecté (rubrique 06).</p>}
                {isSuperAdmin && hasSplit && (quote.driverAmount ?? 0) > 0 && (
                    <form action={toggleDriverPaid} className="print:hidden">
                      <input type="hidden" name="quoteId" value={quote.id} />
                      <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                      <p className="mb-1 text-gray-800">
                        Indemnité à reverser : <strong>{formatAmount(quote.driverAmount ?? 0, quote.quoteCurrency)}</strong>
                      </p>
                      {quote.driverPaidAt ? (
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">Versée le {formatMgDateTime(quote.driverPaidAt)}</span>
                          <button className="text-xs text-gray-600 underline">Annuler</button>
                        </p>
                      ) : (
                        <button className="rounded-lg border border-green-600 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">Marquer l’indemnité comme versée</button>
                      )}
                    </form>
                  )}
                {!(isSuperAdmin && hasSplit && (quote.driverAmount ?? 0) > 0) && <p className="text-xs text-gray-500">Le versement se note ici (super admin) une fois le montant ventilé avec une indemnité.</p>}
              </section>

              <details className="rounded-xl border border-gray-200 bg-white shadow-sm print:hidden">
                <summary className="cursor-pointer px-6 py-4 text-sm font-semibold text-gray-700">Marquage manuel « acompte reçu » / « solde reçu »</summary>
                <div className="space-y-3 px-6 pb-5 text-sm">
                  <p className="text-xs text-gray-500">À utiliser seulement sans paiement enregistré ci-dessus : ces cases se cochent toutes seules quand les paiements atteignent les montants.</p>
                  <form action={toggleDepositPaid} className="mt-3 print:hidden">
                      <input type="hidden" name="quoteId" value={quote.id} />
                      {quote.depositPaidAt ? (
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                            Acompte reçu le {formatMgDateTime(quote.depositPaidAt)} (GMT+3)
                          </span>
                          <button className="text-xs text-gray-600 underline">Annuler</button>
                        </p>
                      ) : (
                        <button className="rounded-lg border border-green-600 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">
                          Marquer l’acompte comme reçu
                        </button>
                      )}
                    </form>
                    {/* Solde (reste après l'acompte) : suivi pour la comptabilité. */}
                    {quote.quoteTotalAmount ? (
                      <form action={toggleBalancePaid} className="mt-3 print:hidden">
                        <input type="hidden" name="quoteId" value={quote.id} />
                        <input type="hidden" name="returnTo" value={`/admin/demandes/${quote.id}`} />
                        <p className="mb-1 text-gray-800">
                          Solde : <strong>{formatAmount(Math.max(quote.quoteTotalAmount - (deposit ?? 0), 0), quote.quoteCurrency)}</strong>
                        </p>
                        {quote.balancePaidAt ? (
                          <p className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-green-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                              Solde reçu le {formatMgDateTime(quote.balancePaidAt)} (GMT+3)
                            </span>
                            <button className="text-xs text-gray-600 underline">Annuler</button>
                          </p>
                        ) : (
                          <button className="rounded-lg border border-green-600 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">
                            Marquer le solde comme reçu
                          </button>
                        )}
                      </form>
                    ) : null}
                </div>
              </details>
            </>
          ),
          documents: (
            <>
              <section id="documents" className="scroll-mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden target:ring-4 target:ring-orange-200" aria-labelledby="documents-title">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="documents-title" className="text-lg font-semibold">
                    Documents
                    {unseenDocuments > 0 && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white">{unseenDocuments} nouveau{unseenDocuments > 1 ? 'x' : ''}</span>}
                  </h2>
                  {unseenDocuments > 0 && (
                    <form action={markDocumentsSeenAction}>
                      <input type="hidden" name="quoteId" value={quote.id} />
                      <button className="text-xs font-medium text-blue-700 hover:underline">Tout marquer comme vu</button>
                    </form>
                  )}
                </div>
                <p className="mb-4 text-xs text-gray-500">Fichiers rangés dans un dossier privé du serveur. Le client peut aussi en envoyer depuis son lien de suivi (preuve de paiement, passeport, billet).</p>
                {documents === null ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Documents indisponibles : exécutez le script 0022_quote_documents_phpmyadmin.sql.</p>
                ) : (
                  <>
                    {documents.length > 0 && (
                      <ul className="mb-5 divide-y divide-gray-100 rounded-lg border border-gray-100">
                        {documents.map((d) => (
                          <li key={d.id} className={`flex flex-wrap items-start justify-between gap-3 px-3 py-2.5 ${d.source === 'CLIENT' && !d.seenAt ? 'bg-orange-50' : ''}`}>
                            <div className="min-w-0">
                              <a href={`/admin/demandes/${quote.id}/documents/${d.id}`} target="_blank" rel="noopener" className="break-all font-semibold text-blue-700 hover:underline">{d.originalName}</a>
                              <p className="text-xs text-gray-500">
                                {DOCUMENT_KIND_LABELS[d.kind as DocumentKind]?.fr || d.kind} · {formatFileSize(d.size)} · {d.source === 'CLIENT' ? 'envoyé par le client' : `ajouté par ${d.uploadedBy}`} · {mgDateTime(d.createdAt)}
                              </p>
                              {d.note && <p className="text-xs text-gray-700">« {d.note} »</p>}
                              {d.source === 'CLIENT' && !d.seenAt && <p className="text-xs font-semibold text-accent">Nouveau</p>}
                              {d.source === 'EQUIPE' && d.sharedWithClient && <p className="text-xs text-green-700">Visible par le client</p>}
                            </div>
                            <div className="flex flex-col items-end gap-1 text-xs">
                              {d.kind === 'PREUVE_PAIEMENT' && <a href="#paiements" className="font-medium text-blue-700 hover:underline">Enregistrer le paiement</a>}
                              {d.source === 'EQUIPE' && (
                                <form action={toggleDocumentShareAction}>
                                  <input type="hidden" name="documentId" value={d.id} />
                                  <button className="text-gray-600 hover:underline">{d.sharedWithClient ? 'Ne plus partager' : 'Partager avec le client'}</button>
                                </form>
                              )}
                              {isSuperAdmin && (
                                <form action={removeDocumentAction}>
                                  <input type="hidden" name="documentId" value={d.id} />
                                  <button className="text-gray-500 hover:text-red-700 hover:underline">Retirer</button>
                                </form>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                    <EditDisclosure label="Ajouter un document" kind="add">
                <AdminDocumentUpload quoteId={quote.id} />
              </EditDisclosure>
                  </>
                )}
              </section>
            </>
          ),
          echanges: (
            <>
              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="mb-3 text-lg font-semibold">Client</h2>
                <dl className="grid gap-3 sm:grid-cols-3">
                  <div><dt className="text-xs text-gray-500">Nom</dt><dd className="mt-1 font-medium text-gray-900">{quote.firstName} {quote.lastName}</dd></div>
                  <div><dt className="text-xs text-gray-500">Contact</dt><dd className="mt-1 break-all text-gray-900">{quote.email || '—'}<br />{quote.phone || '—'}</dd></div>
                  <div><dt className="text-xs text-gray-500">Pays · langue</dt><dd className="mt-1 text-gray-900">{quote.country || '—'} · {quote.locale.toUpperCase()}</dd></div>
                </dl>
                {customerKey && (
                  <Link href={`/admin/clients/${encodeURIComponent(customerKey)}`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:underline print:hidden">Ouvrir la fiche client →</Link>
                )}
              </section>

              <section id="journal" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden" aria-labelledby="journal-title">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="journal-title" className="text-lg font-semibold">Journal des échanges</h2>
                  {customerKey && (
                    <Link href={`/admin/clients/${encodeURIComponent(customerKey)}`} className="text-xs font-medium text-blue-700 hover:underline">
                      Fiche client
                    </Link>
                  )}
                </div>
                <p className="mb-4 text-xs text-gray-500">Notez chaque échange avec le client (WhatsApp, téléphone, e-mail, rencontre) pour garder l’historique de la négociation.</p>
                {interactions === null ? (
                  <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Journal indisponible : exécutez le script 0020_quote_interactions_negotiation_phpmyadmin.sql.</p>
                ) : (
                  <>
                    {interactions.length > 0 && (
                      <ol className="mb-5 space-y-4">
                        {interactions.map((i) => (
                          <li key={i.id} className="border-l-2 border-accent/40 pl-3">
                            <p className="text-xs text-gray-500">
                              {mgDateTime(i.occurredAt)} · {isInteractionChannel(i.channel) ? INTERACTION_CHANNEL_LABELS[i.channel] : i.channel}
                              {isInteractionDirection(i.direction) ? ` · ${INTERACTION_DIRECTION_LABELS[i.direction].toLowerCase()}` : ''}
                            </p>
                            <p className="mt-1 whitespace-pre-line text-gray-800">{i.summary}</p>
                            <p className="text-xs text-gray-500">{i.author}</p>
                          </li>
                        ))}
                      </ol>
                    )}
                    <EditDisclosure label="Noter un échange" kind="add">
                <QuoteInteractionForm quoteId={quote.id} defaultChannel={channelForSource(effectiveContactSource(quote)) === 'AUTRE' ? 'WHATSAPP' : channelForSource(effectiveContactSource(quote))} />
              </EditDisclosure>
                  </>
                )}
              </section>

              <section id="emails" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden" aria-labelledby="emails-title">
                <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="emails-title" className="text-lg font-semibold">{lang === 'en' ? 'Emails sent to the client' : 'E-mails envoyés au client'}{sentEmails?.length ? <span className="ml-2 text-sm font-normal text-gray-500">({sentEmails.length})</span> : null}</h2>
                  {customerKey && <Link href={`/admin/clients/${encodeURIComponent(customerKey)}#emails`} className="text-xs font-medium text-blue-700 hover:underline">{lang === 'en' ? 'All their emails' : 'Tous ses e-mails'}</Link>}
                </div>
                <p className="mb-4 text-xs text-gray-500">{lang === 'en' ? 'Exact content of every email sent for this request. Click to read.' : 'Contenu exact de chaque e-mail envoyé pour cette demande. Cliquez pour le lire.'}</p>
                <EmailHistory items={sentEmails} lang={lang} />
              </section>

              <section id="notes" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="text-lg font-semibold">Notes privées</h2>
                <p className="mb-3 text-xs text-gray-500">Visibles uniquement par l’équipe.</p>
                {quote.adminNotes ? (
                  <div className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-gray-800">{quote.adminNotes}</div>
                ) : (
                  <p className="text-gray-500">Aucune note.</p>
                )}
                <EditDisclosure label={quote.adminNotes ? 'Modifier les notes' : 'Ajouter une note'} kind={quote.adminNotes ? 'edit' : 'add'}>
                  <form action={saveNotes} className="space-y-3">
                    <input type="hidden" name="id" value={quote.id} />
                    <textarea
                      name="adminNotes"
                      aria-label="Notes privées"
                      defaultValue={quote.adminNotes || ''}
                      rows={5}
                      maxLength={20000}
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                      placeholder="Notes internes (non visibles par le client)..."
                    />
                    <div className="flex justify-end">
                      <FormSubmitButton label="Enregistrer les notes" pendingLabel="Enregistrement..." className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft disabled:opacity-60" />
                    </div>
                  </form>
                </EditDisclosure>
              </section>

              {otherQuotes.length > 0 && (
                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                  <h2 className="mb-2 text-lg font-semibold">Autres demandes ({quote.email})</h2>
                  <ul className="divide-y divide-gray-100">
                    {otherQuotes.map((oq) => (
                      <li key={oq.id} className="py-2">
                        <Link href={`/admin/demandes/${oq.id}`} className="font-medium text-blue-700 hover:underline">
                          {oq.reference}
                        </Link>
                        <span className="ml-2 text-xs text-gray-500">{quoteStatusLabel(oq.status)}</span>
                        {oq.circuitTitle && <p className="truncate text-xs text-gray-500">{oq.circuitTitle}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ),
          organisation: (
            <>
              <section id="affectation" className="scroll-mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm target:border-orange-400 target:ring-4 target:ring-orange-200">
                <h2 className="mb-3 text-lg font-semibold">Véhicule et chauffeur</h2>
                {(assignedDriver || assignedUnit) && (
                  <div className="mb-3 rounded-lg bg-blue-50 p-3">
                    {assignedUnit && (
                      <p className="font-semibold text-blue-950">
                        🚙 {fleetLabel(assignedUnit)}{assignedUnit.seats ? <span className="font-normal"> · {assignedUnit.seats} places</span> : null}
                      </p>
                    )}
                    {assignedDriver ? (
                      <p className={assignedUnit ? 'mt-0.5 text-blue-950' : 'font-semibold text-blue-950'}>
                        👤 {assignedDriver.name}
                        {assignedDriver.isTemporary && (
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-900">Renfort / temporaire</span>
                        )}
                        {assignedDriver.phone ? <span className="text-xs font-normal text-blue-900"> · {assignedDriver.phone}</span> : null}
                        {assignedUnit && assignedUnit.defaultDriverId && assignedUnit.defaultDriverId !== assignedDriver.id && (
                          <span className="ml-1 text-xs font-normal text-blue-900">(remplace le titulaire {assignedUnit.defaultDriverName || ''})</span>
                        )}
                      </p>
                    ) : (
                      <p className={`mt-0.5 text-xs font-semibold ${driverDue ? 'text-orange-700' : 'text-gray-500'}`}>{driverDue ? 'Chauffeur non affecté' : 'Chauffeur à affecter après confirmation du devis'}</p>
                    )}
                    {!assignedUnit && assignedDriver && (
                      <p className="text-xs text-blue-900">
                        {assignedDriver.vehicleLabel || (fleet ? 'Véhicule de la flotte non choisi' : <>Véhicule non précisé<AssignShortcut href={`/admin/parc?onglet=chauffeurs&modifier=${assignedDriver.id}#chauffeur-${assignedDriver.id}`} kind="vehicle" label="Préciser le véhicule du chauffeur" /></>)}
                        {assignedDriver.vehicleSeats ? ` · ${assignedDriver.vehicleSeats} places` : ''}
                      </p>
                    )}
                  </div>
                )}
                {shortage && 'missing' in shortage && shortage.missing > 0 && (
                  <p className="mb-3 rounded-lg bg-red-50 p-2.5 text-xs font-medium text-red-800">
                    Capacité insuffisante sur ces dates : {shortage.required} véhicule(s) requis pour {shortage.capacity} place(s)/capacité ({shortage.missing} manquant(s)). Pensez à affecter un chauffeur temporaire.
                  </p>
                )}
                {period && fleet && (
                  <div className={`mb-3 rounded-lg p-3 text-xs ${freeUnits.length ? 'bg-green-50 text-green-900' : 'bg-amber-50 text-amber-900'}`}>
                    <p className="font-semibold">
                      {freeUnits.length
                        ? `${freeUnits.length} véhicule(s) libre(s) du ${shortDay(period.start)} au ${shortDay(period.end)} (retour à vide compris) : un clic affecte le véhicule et son chauffeur titulaire.`
                        : `Aucun autre véhicule libre du ${shortDay(period.start)} au ${shortDay(period.end)}.`}
                    </p>
                    {freeUnits.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                        {freeUnits.slice(0, 8).map((u) => (
                          <form key={u.id} action={assignDriver}>
                            <input type="hidden" name="quoteId" value={quote.id} />
                            <input type="hidden" name="fleetVehicleId" value={u.id} />
                            <input type="hidden" name="driverId" value="__auto__" />
                            <button type="submit" className="rounded-full border border-green-300 bg-white px-3 py-1 text-left font-semibold text-green-800 hover:bg-green-100">
                              {fleetLabel(u)}
                              <span className="font-normal text-green-700">
                                {u.defaultDriverName ? ` · ${u.defaultDriverName}${u.defaultDriverFree ? '' : ' (occupé : choisir un renfort)'}` : ' · sans titulaire'}
                              </span>
                            </button>
                          </form>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                {period && availability && (!fleet || freeDrivers.length > 0) && (
                  <div className={`mb-3 rounded-lg p-3 text-xs ${freeDrivers.length ? 'bg-green-50 text-green-900' : 'bg-amber-50 text-amber-900'}`}>
                    <p className="font-semibold">
                      {freeDrivers.length
                        ? `${freeDrivers.length} chauffeur(s) libre(s) du ${shortDay(period.start)} au ${shortDay(period.end)}${fleet ? ' (pour remplacer le chauffeur, renfort compris)' : ' (retour à vide compris)'}`
                        : `Aucun autre chauffeur libre du ${shortDay(period.start)} au ${shortDay(period.end)} : ajoutez un renfort dans Chauffeurs.`}
                    </p>
                    {freeDrivers.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                        {freeDrivers.slice(0, 6).map((d) => (
                          <form key={d.id} action={assignDriver}>
                            <input type="hidden" name="quoteId" value={quote.id} />
                            <input type="hidden" name="driverId" value={d.id} />
                            <button type="submit" className="rounded-full border border-green-300 bg-white px-3 py-1 font-semibold text-green-800 hover:bg-green-100">
                              {assignedDriver ? 'Remplacer par' : 'Affecter'} {d.name}
                              <span className="font-normal text-green-700">{d.isTemporary ? ' · renfort' : ''}</span>
                            </button>
                          </form>
                        ))}
                      </div>
                    )}
                    {!freeDrivers.length && (
                      <Link href="/admin/parc?onglet=chauffeurs" className="mt-1 inline-block font-semibold underline print:hidden">Ajouter un chauffeur</Link>
                    )}
                  </div>
                )}
                <EditDisclosure label={assignedDriver || assignedUnit ? 'Changer le véhicule ou le chauffeur' : 'Affecter le véhicule et le chauffeur'} kind={assignedDriver || assignedUnit ? 'edit' : 'add'} open={!assignedDriver && !assignedUnit && quote.status === 'CONFIRME'}>
                <form action={assignDriver} className="space-y-2 print:hidden">
                    <input type="hidden" name="quoteId" value={quote.id} />
                    {fleet ? (
                      <label className="block text-xs font-medium text-gray-600">
                        Véhicule de la flotte
                        <select
                          key={quote.assignedVehicleId}
                          name="fleetVehicleId"
                          defaultValue={quote.assignedVehicleId || ''}
                          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                        >
                          <option value="">— Aucun véhicule précis —</option>
                          {fleet.map((u) => (
                            <option key={u.id} value={u.id}>
                              {period ? (u.free ? '✓ Libre — ' : '✗ Occupé — ') : ''}{fleetLabel(u)}{u.defaultDriverName ? ` — titulaire ${u.defaultDriverName}` : ''}
                              {u.busyWith.length ? ` (${u.busyWith.map((t) => `${t.client} du ${shortDay(t.start)} au ${shortDay(t.end)}`).join(', ')})` : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <label className="block text-xs font-medium text-gray-600">
                        Modèle de véhicule
                        <select
                          key={quote.vehicleCode}
                          name="vehicleCode"
                          defaultValue={quote.vehicleCode || ''}
                          className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                        >
                          <option value="">{quote.vehicleCode ? '— Garder le véhicule actuel —' : '— Véhicule à choisir —'}</option>
                          {vehicles.map((v) => (
                            <option key={v.code} value={v.code}>{v.name}{v.capacity ? ` — ${v.capacity} pl.` : ''}</option>
                          ))}
                        </select>
                        <span className="mt-1 block font-normal text-gray-500">Enregistrez les véhicules (immatriculation, chauffeur titulaire) dans <Link href="/admin/parc" className="text-blue-700 underline">Parc et chauffeurs</Link> pour les affecter en un clic.</span>
                      </label>
                    )}
                    <label className="block text-xs font-medium text-gray-600">
                      Chauffeur
                      <select
                        key={quote.assignedDriverId}
                        name="driverId"
                        defaultValue={fleet ? '__auto__' : quote.assignedDriverId || ''}
                        className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                      >
                        {fleet && <option value="__auto__">— Chauffeur titulaire du véhicule choisi{assignedDriver ? ` (sinon : garder ${assignedDriver.name})` : ''} —</option>}
                        <option value="">— Aucun chauffeur —</option>
                        {(availability ?? drivers.map((d) => ({ ...d, free: true, busyWith: [] as { reference: string; start: Date; end: Date }[] }))).map((d) => (
                          <option key={d.id} value={d.id}>
                            {availability ? (d.free ? '✓ Libre — ' : '✗ Occupé — ') : ''}{d.name}{d.isTemporary ? ' (renfort)' : ''}
                            {d.busyWith.length ? ` (${d.busyWith.map((t) => `${t.reference.split('-')[1] || t.reference} du ${shortDay(t.start)} au ${shortDay(t.end)}`).join(', ')})` : ''}
                            {fleet && d.id === quote.assignedDriverId ? ' — actuel' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    <FormSubmitButton label="Enregistrer" pendingLabel="…" className="w-full rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60" />
                    <p className="text-xs text-gray-500">Véhicule et chauffeur se changent à tout moment (Admin et Super admin), par exemple pour mettre un renfort.</p>
                  </form>
              </EditDisclosure>
              </section>

              {quote.status !== 'PERDU' && (
                <section id="modifier-voyage" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm print:hidden" aria-labelledby="trip-modification-title">
                  <h2 id="trip-modification-title" className="mb-1 text-lg font-semibold">Modifier le voyage</h2>
                  <p className="mb-4 text-xs text-gray-500">
                    Changement de circuit, de dates ou de montant. Réservé à Vonjy (super-admin) : un admin ou un chauffeur n’en a pas le droit.
                  </p>
                  {modifications === null ? (
                    <p className="rounded-lg bg-amber-50 p-3 text-amber-900">Exécutez d’abord le script <code>0016_quote_modifications_phpmyadmin.sql</code> pour activer les modifications.</p>
                  ) : isSuperAdmin ? (
                    <EditDisclosure label="Modifier le voyage…">
                <TripModificationForm
                        quoteId={quote.id}
                        kind={modificationKind}
                        circuits={circuitOptions}
                        current={{
                          circuitSlug: quote.circuitSlug,
                          startDate: isoDay(quote.startDate),
                          endDate: isoDay(quote.endDate),
                          totalAmount: quote.quoteTotalAmount,
                          currency: quote.quoteCurrency || 'EUR',
                        }}
                      />
              </EditDisclosure>
                  ) : (
                    <p className="rounded-lg bg-gray-50 p-3 text-gray-700">Seul Vonjy (super-admin) peut modifier et valider un changement de voyage.</p>
                  )}
                </section>
              )}
            </>
          ),
          administratif: (
            <>
              <section id="prestation" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm" aria-labelledby="commercial-title">
                <h2 id="commercial-title" className="mb-1 text-lg font-semibold">Prestation et origine</h2>
                <p className="mb-4 text-xs text-gray-500">Type de prestation demandé et canal par lequel le client est arrivé.</p>
                <dl className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Prestation</dt><dd className="mt-1 font-medium text-gray-900">{SERVICE_TYPE_LABELS[effectiveServiceType(quote)].fr}</dd></div>
                <div className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">Origine du contact</dt><dd className="mt-1 font-medium text-gray-900">{CONTACT_SOURCE_LABELS[effectiveContactSource(quote)]}{quote.sourceDetail ? ` · ${quote.sourceDetail}` : ''}</dd></div>
              </dl>
              <EditDisclosure label="Modifier">
                <QuoteCommercialForm
                    quoteId={quote.id}
                    serviceType={effectiveServiceType(quote)}
                    contactSource={effectiveContactSource(quote)}
                    sourceDetail={quote.sourceDetail}
                  />
              </EditDisclosure>
              </section>

              <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-sm">
                <h2 className="mb-3 text-lg font-semibold">Historique des modifications du voyage</h2>
                {modifications && modifications.length > 0 ? (
                      <div>
                                <ol className="space-y-3">
                          {modifications.map((m) => (
                            <li key={m.id} className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                              <p className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                                <span className="rounded bg-ink px-2 py-0.5 font-semibold text-white">{kindLabel[m.kind] || m.kind}</span>
                                {mgDateTime(m.createdAt)} · par {m.createdBy}
                                {m.kind !== 'AVANT_ACCEPTATION' && (
                                  m.clientAcceptedAt
                                    ? <span className="rounded bg-green-100 px-2 py-0.5 font-semibold text-green-800">Acceptée par le client le {mgDateTime(m.clientAcceptedAt)}</span>
                                    : <span className="rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">En attente du client</span>
                                )}
                              </p>
                              <p className="mt-2 text-gray-800"><span className="text-gray-500">Avant :</span> {m.previousCircuitTitle || m.previousCircuitSlug || 'sur mesure'} · {formatTripDate(m.previousStartDate)} → {formatTripDate(m.previousEndDate)}{m.previousTotalAmount !== null ? ` · ${formatAmount(m.previousTotalAmount, m.currency)}` : ''}</p>
                              <p className="text-gray-900"><span className="text-gray-500">Après :</span> <strong>{m.newCircuitTitle || m.newCircuitSlug || 'sur mesure'} · {formatTripDate(m.newStartDate)} → {formatTripDate(m.newEndDate)}{m.newTotalAmount !== null ? ` · ${formatAmount(m.newTotalAmount, m.currency)}` : ''}</strong></p>
                              <p className="mt-1 text-gray-600"><span className="text-gray-500">Motif :</span> {m.reason}</p>
                            </li>
                          ))}
                        </ol>
                      </div>
                ) : (
                  <p className="text-gray-500">Aucune modification du voyage.</p>
                )}
              </section>

              {isSuperAdmin && (
                <div className="rounded-xl border-2 border-dashed border-red-200 p-1 print:hidden">
                  <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-red-800">Opérations sensibles</p>
                  {isSuperAdmin && (
                    <section id="zone-sensible" className="scroll-mt-24 rounded-xl border border-red-200 bg-red-50/50 p-5 print:hidden">
                      <h2 className="mb-1 text-sm font-semibold text-red-900">Zone sensible</h2>
                      <p className="mb-3 text-xs text-red-700">
                        Supprime définitivement cette demande et son historique.
                      </p>
                      <DeleteQuoteForm quoteId={quote.id} reference={quote.reference} />
                    </section>
                  )}
                </div>
              )}
            </>
          ),
        }}
      />
    </div>
  )
}
