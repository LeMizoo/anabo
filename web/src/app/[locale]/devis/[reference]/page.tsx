import { formatTimestamp } from '@/lib/datetime'
import { OFFICIAL_CONTACT, whatsappHref } from '@/lib/contact'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { FileCheck, FileText, Receipt } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { titleCase, titleSizeClass } from '@/lib/typography'
import { locales, defaultLocale, type Locale } from '@/lib/i18n'
import { verifyQuoteToken } from '@/lib/quote-token'
import { calendarDaysBetween, getCancellationStatus } from '@/lib/cancellation'
import { getPaymentSettings, depositAmount, formatAmount } from '@/lib/payment-settings'
import { parseVehicleEstimateSnapshot, type FuelEstimateSnapshot } from '@/lib/trip-pricing'
import { legacyDepositAmount } from '@/lib/payments'
import { ClientDocumentUpload } from '@/components/customer/ClientDocumentUpload'
import { DOCUMENT_KIND_LABELS, type DocumentKind } from '@/lib/document-kinds'
import { Paperclip, Route } from 'lucide-react'
import { loadQuoteProgramme } from '@/lib/quote-programme'

const REFERENCE_PATTERN = /^AR-[A-Z0-9]+-[A-F0-9]+$/

function safeLocale(value: string): Locale {
  return locales.includes(value as Locale) ? (value as Locale) : defaultLocale
}

export const dynamic = 'force-dynamic'

// Pages personnelles des clients : exclues des moteurs de recherche.
export const metadata = {
  robots: { index: false, follow: false },
}

type Props = {
  params: Promise<{ locale: string; reference: string }>
  searchParams: Promise<{ token?: string; error?: string }>
}

async function confirm(formData: FormData) {
  'use server'
  const quoteId = String(formData.get('quoteId') || '')
  const token = String(formData.get('token') || '')
  const rawReference = String(formData.get('reference') || '')
  // Valeurs issues du formulaire : validées pour éviter toute redirection externe.
  const locale = safeLocale(String(formData.get('locale') || ''))
  const reference = REFERENCE_PATTERN.test(rawReference) ? rawReference : ''

  const { redirect } = await import('next/navigation')

  if (!reference) {
    redirect(`/${locale}`)
  }

  if (!quoteId || !token) {
    redirect(`/${locale}/devis/${reference}?error=invalid`)
  }

  // La case « J'accepte les conditions » est aussi vérifiée côté serveur.
  if (formData.get('acceptConditions') !== 'on') {
    redirect(`/${locale}/devis/${reference}?token=${encodeURIComponent(token)}`)
  }

  const { confirmQuoteByClient } = await import('@/lib/quote-actions')
  const result = await confirmQuoteByClient(quoteId, token)

  if (!result.success) {
    redirect(`/${locale}/devis/${reference}?error=${encodeURIComponent(result.error || 'unknown')}`)
  }
  redirect(`/${locale}/devis/${reference}?confirmed=1`)
}

/** Le client accepte une modification de son voyage (force majeure ou accord commun pendant le séjour). */
async function acceptModification(formData: FormData) {
  'use server'
  const quoteId = String(formData.get('quoteId') || '')
  const token = String(formData.get('token') || '')
  const modificationId = String(formData.get('modificationId') || '')
  const rawReference = String(formData.get('reference') || '')
  const locale = safeLocale(String(formData.get('locale') || ''))
  const reference = REFERENCE_PATTERN.test(rawReference) ? rawReference : ''
  const { redirect } = await import('next/navigation')
  if (!reference) redirect(`/${locale}`)
  if (formData.get('acceptModification') !== 'on') redirect(`/${locale}/devis/${reference}?token=${encodeURIComponent(token)}`)
  const { acceptTripModificationByClient } = await import('@/lib/trip-modification')
  const result = await acceptTripModificationByClient(quoteId, token, modificationId)
  if (!result.success) redirect(`/${locale}/devis/${reference}?error=${encodeURIComponent(result.error)}`)
  redirect(`/${locale}/devis/${reference}?token=${encodeURIComponent(token)}`)
}

const MODIFICATION_COPY = {
  fr: { title: 'Modification de votre voyage', forceMajeure: 'En raison d’un cas de force majeure, je vous propose la modification suivante.', duringTrip: 'Comme convenu ensemble pendant votre séjour, voici la modification de votre voyage.', reason: 'Motif', before: 'Avant', after: 'Après', amount: 'Montant total', accept: 'J’accepte cette modification de mon voyage.', button: 'Accepter la modification', accepted: 'Modification acceptée le', note: 'L’acompte déjà versé reste acquis ; la différence éventuelle est reportée sur le solde. Votre première acceptation du devis reste la référence pour les conditions d’annulation.' },
  en: { title: 'Change to your trip', forceMajeure: 'Due to force majeure, I am proposing the following change.', duringTrip: 'As agreed together during your stay, here is the change to your trip.', reason: 'Reason', before: 'Before', after: 'After', amount: 'Total amount', accept: 'I accept this change to my trip.', button: 'Accept the change', accepted: 'Change accepted on', note: 'The deposit already paid is kept; any difference is carried over to the balance. Your first acceptance of the quote remains the reference for the cancellation terms.' },
  it: { title: 'Modifica del vostro viaggio', forceMajeure: 'A causa di un caso di forza maggiore, vi propongo la seguente modifica.', duringTrip: 'Come concordato insieme durante il soggiorno, ecco la modifica del vostro viaggio.', reason: 'Motivo', before: 'Prima', after: 'Dopo', amount: 'Importo totale', accept: 'Accetto questa modifica del mio viaggio.', button: 'Accettate la modifica', accepted: 'Modifica accettata il', note: 'L’acconto già versato resta acquisito; l’eventuale differenza è riportata sul saldo. La vostra prima accettazione del preventivo resta il riferimento per le condizioni di cancellazione.' },
}

const DOCUMENTS_COPY = {
  fr: { title: 'Mes documents', programme: 'Programme personnalisé (PDF)', quote: 'Devis (PDF)', reservation: 'Confirmation de réservation (PDF)', receipt: 'Reçu', paid: 'Payé', remaining: 'Reste à payer' },
  en: { title: 'My documents', programme: 'Tailor-made itinerary (PDF)', quote: 'Quote (PDF)', reservation: 'Booking confirmation (PDF)', receipt: 'Receipt', paid: 'Paid', remaining: 'Remaining' },
  it: { title: 'I miei documenti', programme: 'Programma su misura (PDF)', quote: 'Preventivo (PDF)', reservation: 'Conferma di prenotazione (PDF)', receipt: 'Ricevuta', paid: 'Pagato', remaining: 'Resta da pagare' },
}

export default async function DevisPage({ params, searchParams }: Props) {
  const { locale, reference } = await params
  const { token, error } = await searchParams
  const t = await getTranslations({ locale, namespace: 'quotePage' })
  const tq = await getTranslations({ locale, namespace: 'quoteEstimate' })
  const errorMessage = error ? decodeURIComponent(error) : ''
  const errorTranslations: Record<string, string> = {
    'Lien invalide.': t('invalidLink'),
    'Demande introuvable.': t('requestNotFound'),
    "Ce devis n'est pas disponible à la confirmation.": t('notReady'),
    'Une erreur est survenue lors de la confirmation.': t('confirmationError'),
  }
  const localizedError = errorTranslations[errorMessage] || errorMessage

  const { prisma } = await import('@/lib/prisma')
  if (!REFERENCE_PATTERN.test(reference)) notFound()

  const quote = await prisma.quoteRequest.findUnique({
    where: { reference },
  })
  if (!quote) notFound()

  // Les données personnelles et le contenu du devis ne sont visibles
  // qu'avec le lien signé envoyé par e-mail.
  const hasValidToken = !!token && verifyQuoteToken(quote.id, token)
  let fuelEstimate: FuelEstimateSnapshot | null = null
  let fuelIncluded = false
  if (hasValidToken && quote.estimateDetails) {
    try {
      const snapshot = parseVehicleEstimateSnapshot(JSON.parse(quote.estimateDetails))
      fuelEstimate = snapshot?.fuelEstimate ?? null
      fuelIncluded = !!snapshot?.fuelIncluded
    } catch (error) {
      console.error('[devis] Impossible de lire l’estimation carburant du devis :', error)
    }
  }
  const canConfirm = quote.status === 'DEVIS_ENVOYE' && hasValidToken
  const lastModification = hasValidToken
    ? await prisma.quoteModification
        .findFirst({ where: { quoteId: quote.id, NOT: { kind: 'AVANT_ACCEPTATION' } }, orderBy: { createdAt: 'desc' } })
        .catch(() => null)
    : null
  const mc = MODIFICATION_COPY[safeLocale(locale)]
  const dc = DOCUMENTS_COPY[safeLocale(locale)]
  // Reçus des paiements (table absente tant que la migration 0021 n'est pas passée)
  const receipts = hasValidToken
    ? await prisma.quotePayment.findMany({ where: { quoteId: quote.id, cancelledAt: null }, orderBy: { paidAt: 'asc' } }).catch(() => [])
    : []
  // Programme personnalisé, seulement s'il est partagé (table absente tant que le script 0028 n'est pas passé)
  const sharedProgramme = hasValidToken ? Boolean((await loadQuoteProgramme(quote.id)).programme?.sharedWithClient) : false
  // Documents envoyés par le client ou partagés par l'équipe (table absente tant que la migration 0022 n'est pas passée)
  const clientDocuments = hasValidToken
    ? await prisma.quoteDocument
        .findMany({ where: { quoteId: quote.id, deletedAt: null, OR: [{ source: 'CLIENT' }, { sharedWithClient: true }] }, orderBy: { createdAt: 'asc' } })
        .catch(() => null)
    : null
  const docHref = (id: string) => `/api/devis-documents?ref=${encodeURIComponent(quote.reference)}&token=${encodeURIComponent(token || '')}&doc=${id}`
  const pdfHref = (type: string, paymentId?: string) =>
    `/api/devis-pdf?ref=${encodeURIComponent(quote.reference)}&token=${encodeURIComponent(token || '')}&type=${type}${paymentId ? `&paiement=${paymentId}` : ''}`
  const hasQuotePdf = quote.status === 'DEVIS_ENVOYE' || quote.status === 'CONFIRME'
  const daysUntilDeparture = quote.startDate ? calendarDaysBetween(new Date(), quote.startDate) : null
  const acceptance = getCancellationStatus(quote.clientAcceptedAt, quote.acceptedStartDate || quote.startDate)
  const intlLocale = locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR'
  const payment = await getPaymentSettings()
  const deposit = depositAmount(quote.quoteTotalAmount, payment.depositPercent)
  const paidSum =
    receipts.filter((r) => r.currency === (quote.quoteCurrency || 'EUR')).reduce((sum, r) => sum + r.amount, 0) +
    legacyDepositAmount(quote, receipts, deposit)

  // Bloc « acompte » : montant, moyen de paiement, référence à indiquer.
  const depositBlock = payment.depositPercent > 0 && (
    <div className="space-y-1 rounded-2xl border border-accent/20 bg-accent/5 p-4 text-sm text-ink">
      <p className="font-semibold">{t('depositTitle')}</p>
      <p>{t('depositRequired', { percent: payment.depositPercent })}</p>
      {deposit !== null && (
        <p className="font-semibold">{t('depositAmount', { amount: formatAmount(deposit, quote.quoteCurrency, intlLocale) })}</p>
      )}
      <p>{t('depositHow', { method: payment.method, phone: payment.phoneNumber })}</p>
      {payment.accountHolder && <p>{t('depositHolder', { holder: payment.accountHolder })}</p>}
      <p>{t('depositRef', { reference: quote.reference })}</p>
      {payment.instructions && <p>{payment.instructions}</p>}
      <p className="pt-1 text-xs text-ink/70">{t('depositFinal')}</p>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="mx-auto max-w-2xl rounded-xl bg-white p-8 shadow-sm border border-gray-200">
        <h1 className={`font-bold text-gray-900 mb-2 ${titleSizeClass('md')}`}>
          {titleCase(t('title', { reference: quote.reference }), locale)}
        </h1>
        {hasValidToken && (
          <p className="text-sm text-gray-600 mb-6">
            {quote.firstName} {quote.lastName} — {quote.email}
            <br />
            <span className="text-xs text-gray-500">{formatTimestamp(quote.createdAt, locale)}</span>
          </p>
        )}

        {error && (
          <p className="mb-6 rounded-lg bg-yellow-50 text-yellow-800 p-4 text-sm">
            {errorMessage === 'invalid'
              ? t('invalidLink')
              : localizedError}
          </p>
        )}

        {hasValidToken && (
          <section className="mb-8 whitespace-pre-wrap text-sm text-gray-800">
            {quote.quoteDetails || t('notWritten')}
          </section>
        )}

        {hasValidToken && (
          <div className="mb-6 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            <p>⛽ {tq('fuelNotice')}</p>
            <p className="mt-1 font-medium">
              {fuelEstimate
                ? tq(quote.quoteTotalAmount !== null || fuelIncluded ? 'fuelEstimate' : 'fuelPending', {
                    amount: formatAmount(fuelEstimate.totalCostMGA, 'MGA', intlLocale),
                    litres: new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 }).format(fuelEstimate.estimatedLitres),
                    distance: new Intl.NumberFormat(intlLocale).format(fuelEstimate.totalDistanceKm),
                    vehicles: fuelEstimate.vehicleCount,
                  })
                : tq('fuelManual')}
            </p>
          </div>
        )}

        {lastModification && (
          <section className="mb-6 rounded-xl border border-accent/30 bg-accent/5 p-5 text-sm text-ink">
            <h2 className="text-lg font-semibold">{mc.title}</h2>
            <p className="mt-1 text-ink/75">{lastModification.kind === 'FORCE_MAJEURE' ? mc.forceMajeure : mc.duringTrip}</p>
            <dl className="mt-3 space-y-1.5">
              <div><dt className="inline text-ink/70">{mc.reason} : </dt><dd className="inline">{lastModification.reason}</dd></div>
              <div><dt className="inline text-ink/70">{mc.before} : </dt><dd className="inline">{lastModification.previousCircuitTitle || '—'} · {lastModification.previousStartDate?.toLocaleDateString(intlLocale, { timeZone: 'UTC' })} → {lastModification.previousEndDate?.toLocaleDateString(intlLocale, { timeZone: 'UTC' })}</dd></div>
              <div><dt className="inline text-ink/70">{mc.after} : </dt><dd className="inline font-semibold">{lastModification.newCircuitTitle || '—'} · {lastModification.newStartDate?.toLocaleDateString(intlLocale, { timeZone: 'UTC' })} → {lastModification.newEndDate?.toLocaleDateString(intlLocale, { timeZone: 'UTC' })}</dd></div>
              {lastModification.newTotalAmount !== lastModification.previousTotalAmount && lastModification.newTotalAmount !== null && (
                <div><dt className="inline text-ink/70">{mc.amount} : </dt><dd className="inline font-semibold">{lastModification.previousTotalAmount !== null ? `${formatAmount(lastModification.previousTotalAmount, lastModification.currency, intlLocale)} → ` : ''}{formatAmount(lastModification.newTotalAmount, lastModification.currency, intlLocale)}</dd></div>
              )}
            </dl>
            <p className="mt-3 text-xs text-ink/70">{mc.note}</p>
            {lastModification.clientAcceptedAt ? (
              <p className="mt-3 font-medium text-green-800">✓ {mc.accepted} {lastModification.clientAcceptedAt.toLocaleDateString(intlLocale, { timeZone: 'Indian/Antananarivo' })}</p>
            ) : (
              <form action={acceptModification} className="mt-4 space-y-3">
                <input type="hidden" name="quoteId" value={quote.id} />
                <input type="hidden" name="token" value={token} />
                <input type="hidden" name="modificationId" value={lastModification.id} />
                <input type="hidden" name="reference" value={quote.reference} />
                <input type="hidden" name="locale" value={locale} />
                <label className="flex items-start gap-2">
                  <input type="checkbox" name="acceptModification" required className="mt-0.5 h-4 w-4 accent-accent" />
                  {mc.accept}
                </label>
                <FormSubmitButton className="btn-accent" label={mc.button} pendingLabel={mc.button} />
              </form>
            )}
          </section>
        )}

        {quote.status === 'CONFIRME' && (
          <div className="space-y-2 rounded-lg bg-green-50 p-4 text-sm text-green-800">
            <p className="font-medium">{t('alreadyConfirmed')}</p>
            {hasValidToken && quote.clientAcceptedAt && (
              <p>
                {t('acceptedOn', {
                  date: quote.clientAcceptedAt.toLocaleDateString(intlLocale, { timeZone: 'Indian/Antananarivo' }),
                  time: quote.clientAcceptedAt.toLocaleTimeString(intlLocale, { timeZone: 'Indian/Antananarivo', hour: '2-digit', minute: '2-digit' }),
                })}
              </p>
            )}
            {hasValidToken && quote.depositPaidAt && (
              <p className="font-semibold">
                {t('depositReceived', { date: quote.depositPaidAt.toLocaleDateString(intlLocale, { timeZone: 'Indian/Antananarivo' }) })}
              </p>
            )}
            {hasValidToken && acceptance && (
              <p>
                {acceptance.cancellable
                  ? t('cancellableAccepted', { days: acceptance.daysBeforeDeparture })
                  : t('notCancellableAccepted', { days: Math.max(0, acceptance.daysBeforeDeparture) })}
              </p>
            )}
          </div>
        )}

        {quote.status === 'CONFIRME' && hasValidToken && !quote.depositPaidAt && <div className="mt-4">{depositBlock}</div>}

        {quote.status !== 'CONFIRME' && canConfirm && (
          <form action={confirm} className="space-y-4">
            {depositBlock}
            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-semibold">{t('conditionsTitle')}</p>
              {daysUntilDeparture === null ? (
                <p>{t('departureUnknown')}</p>
              ) : daysUntilDeparture < 15 ? (
                <p className="font-medium text-red-800">{t('lateWarning', { days: Math.max(0, daysUntilDeparture) })}</p>
              ) : (
                <p>{t('cancellableInfo', { days: daysUntilDeparture })}</p>
              )}
              <p>{t('earlyDeparture')}</p>
              <p className="text-xs text-amber-800">{t('acceptanceRecorded')}</p>
            </div>
            <label className="flex items-start gap-2 text-sm text-gray-800">
              <input type="checkbox" name="acceptConditions" required className="mt-1 h-4 w-4" />
              <span>
                {t('acceptConditions')}{' '}
                <Link href={`/${locale}/annulation`} className="underline" target="_blank">
                  {t('cancellationLink')}
                </Link>
              </span>
            </label>
            <input type="hidden" name="quoteId" value={quote.id} />
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="reference" value={quote.reference} />
            <input type="hidden" name="locale" value={locale} />
            <FormSubmitButton
              label={t('confirm')}
              pendingLabel={t('confirming')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-medium text-white transition hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </form>
        )}

        {quote.status !== 'CONFIRME' && !canConfirm && !error && (
          <p className="rounded-lg bg-yellow-50 text-yellow-800 p-4 text-sm">
            {quote.status === 'DEVIS_ENVOYE'
              ? t('invalidLink')
              : t('notReady')}
          </p>
        )}

        {hasValidToken && (hasQuotePdf || sharedProgramme || quote.depositPaidAt || receipts.length > 0 || clientDocuments !== null) && (
          <section className="mt-6 rounded-xl border border-ink/10 bg-white p-5 text-sm text-ink" aria-labelledby="client-docs-title">
            <h2 id="client-docs-title" className="text-lg font-semibold">{dc.title}</h2>
            <ul className="mt-3 space-y-2">
              {sharedProgramme && (
                <li><a href={pdfHref('programme')} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-accent underline underline-offset-4"><Route className="h-4 w-4" aria-hidden="true" />{dc.programme}</a></li>
              )}
              {hasQuotePdf && (
                <li><a href={pdfHref('devis')} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-accent underline underline-offset-4"><FileText className="h-4 w-4" aria-hidden="true" />{dc.quote}</a></li>
              )}
              {quote.depositPaidAt && (
                <li><a href={pdfHref('reservation')} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-accent underline underline-offset-4"><FileCheck className="h-4 w-4" aria-hidden="true" />{dc.reservation}</a></li>
              )}
              {receipts.map((r) => (
                <li key={r.id}>
                  <a href={pdfHref('recu', r.id)} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-accent underline underline-offset-4">
                    <Receipt className="h-4 w-4" aria-hidden="true" />{dc.receipt} {r.receiptNumber} · {formatAmount(r.amount, r.currency, intlLocale)} · {r.paidAt.toLocaleDateString(intlLocale, { timeZone: 'Indian/Antananarivo' })}
                  </a>
                </li>
              ))}
              {(clientDocuments || []).map((d) => (
                <li key={d.id}>
                  <a href={docHref(d.id)} target="_blank" rel="noopener" className="inline-flex items-center gap-2 font-medium text-ink underline underline-offset-4">
                    <Paperclip className="h-4 w-4" aria-hidden="true" />
                    {DOCUMENT_KIND_LABELS[d.kind as DocumentKind]?.[safeLocale(locale)] || d.kind} · {d.originalName}
                  </a>
                </li>
              ))}
            </ul>
            {receipts.length > 0 && typeof quote.quoteTotalAmount === 'number' && (
              <p className="mt-3 text-xs text-ink/70">
                {dc.paid} : {formatAmount(paidSum, quote.quoteCurrency, intlLocale)} · {dc.remaining} : <strong>{formatAmount(Math.max(0, quote.quoteTotalAmount - paidSum), quote.quoteCurrency, intlLocale)}</strong>
              </p>
            )}
            {clientDocuments !== null && quote.status !== 'PERDU' && token && (
              <ClientDocumentUpload reference={quote.reference} token={token} locale={safeLocale(locale)} />
            )}
          </section>
        )}

        <p className="mt-8 text-xs text-gray-500">
          {t('questions')}{' '}
          <a href={`mailto:${OFFICIAL_CONTACT.companyEmail}`} className="underline">{OFFICIAL_CONTACT.companyEmail}</a>
          {' · WhatsApp '}
          <a href={whatsappHref(OFFICIAL_CONTACT.whatsapp)} target="_blank" rel="noopener noreferrer" className="underline">{OFFICIAL_CONTACT.whatsapp}</a>
        </p>
        <p className="mt-3 text-xs text-gray-500">
          <Link href={`/${locale}/annulation`} className="underline">{t('cancellationLink')}</Link>
        </p>
        <p className="mt-3 text-xs text-gray-400">{tq('timeNotice')}</p>
      </div>
    </div>
  )
}
