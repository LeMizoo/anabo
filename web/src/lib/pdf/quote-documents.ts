import { prisma } from '@/lib/prisma'
import { LEGAL_IDENTITY, OFFICIAL_CONTACT } from '@/lib/contact'
import { depositAmount, formatAmount, getPaymentSettings } from '@/lib/payment-settings'
import { formatMgDate, formatTripDate } from '@/lib/datetime'
import { SERVICE_TYPE_LABELS, effectiveServiceType } from '@/lib/commercial'
import { parseVehicleEstimateSnapshot } from '@/lib/trip-pricing'
import { PdfWriter, MUTED } from '@/lib/pdf/pdf-writer'
import { legacyDepositAmount } from '@/lib/payments'

type Lang = 'fr' | 'en' | 'it'
const langOf = (locale: string | null | undefined): Lang => (locale === 'en' || locale === 'it' ? locale : 'fr')
const intl = (lang: Lang) => (lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR')

const COPY = {
  fr: {
    quote: 'Devis', receipt: 'Reçu de paiement', reservation: 'Confirmation de réservation',
    ref: 'Référence', issued: 'Établi le', client: 'Client', trip: 'Votre voyage', details: 'Détail du devis', amounts: 'Montants', payment: 'Paiement de l’acompte', conditions: 'Conditions',
    name: 'Nom', email: 'E-mail', phone: 'Téléphone', country: 'Pays', service: 'Prestation', circuit: 'Circuit', dates: 'Dates', duration: 'Durée', travellers: 'Voyageurs', vehicle: 'Véhicule', driver: 'Chauffeur-guide',
    days: (n: number) => `${n} jour${n > 1 ? 's' : ''}`, adults: (a: number, c: number) => `${a} adulte${a > 1 ? 's' : ''}${c ? `, ${c} enfant${c > 1 ? 's' : ''}` : ''}`,
    toDefine: 'à définir', vehicleRental: 'Location du véhicule', driverAllowance: 'Indemnité du chauffeur-guide', fuelLine: 'Carburant', otherFees: 'Autres frais', total: 'Montant total', deposit: (p: number) => `Acompte (${p} %)`, balance: 'Solde', notSet: 'Montant communiqué par message',
    method: 'Moyen de paiement', number: 'Numéro', holder: 'Titulaire', payRef: 'Motif à indiquer', depositFinal: 'La réservation devient définitive à réception de l’acompte.',
    fuel: 'Le carburant est compris dans le montant (circuit, retour à vide et déplacements pendant les visites). Les droits d’accès aux visites et les entrées de parcs restent à la charge du client.', fuelEstimate: (a: string, l: string, d: string) => `Carburant calculé : ${a} (environ ${l} L pour ${d} km).`,
    cancel: 'Annulation : possible selon la procédure si le devis est accepté au moins 15 jours calendaires avant le départ. En cas de départ anticipé, les jours non utilisés ne sont pas remboursés. Conditions complètes : roadtrip.anabo.mg/fr/annulation',
    change: 'Après acceptation, un changement de circuit ou de dates n’est possible qu’en cas de force majeure ; pendant le séjour, uniquement d’un commun accord.',
    receiptNo: 'Reçu n°', paymentDetail: 'Détail du paiement', paidOn: 'Date du paiement', receivedFrom: 'Reçu de', forQuote: 'Pour le devis', kind: 'Nature', amount: 'Montant', received: 'Montant encaissé', txRef: 'Référence de la transaction', note: 'Note', mobileMoney: 'Mobile Money',
    kinds: { ACOMPTE: 'Acompte', SOLDE: 'Solde', AUTRE: 'Paiement' } as Record<string, string>,
    quoteTotal: 'Montant du devis', paidToDate: 'Total payé à ce jour', remaining: 'Reste à payer', issuedBy: 'Reçu établi par', cancelled: 'ANNULÉ', thanks: 'Merci pour votre confiance.',
    confirmed: 'Votre réservation est confirmée.', confirmedText: 'Nous avons bien reçu votre acompte : votre voyage est réservé. Nous reviendrons vers vous pour les derniers détails avant le départ.', depositOn: 'Acompte reçu le', summary: 'Récapitulatif des paiements', contact: 'Une question ? Écrivez-nous ou contactez-nous sur WhatsApp.',
  },
  en: {
    quote: 'Quote', receipt: 'Payment receipt', reservation: 'Booking confirmation',
    ref: 'Reference', issued: 'Issued on', client: 'Client', trip: 'Your trip', details: 'Quote details', amounts: 'Amounts', payment: 'Deposit payment', conditions: 'Terms',
    name: 'Name', email: 'Email', phone: 'Phone', country: 'Country', service: 'Service', circuit: 'Tour', dates: 'Dates', duration: 'Duration', travellers: 'Travellers', vehicle: 'Vehicle', driver: 'Driver-guide',
    days: (n: number) => `${n} day${n > 1 ? 's' : ''}`, adults: (a: number, c: number) => `${a} adult${a > 1 ? 's' : ''}${c ? `, ${c} child${c > 1 ? 'ren' : ''}` : ''}`,
    toDefine: 'to be confirmed', vehicleRental: 'Vehicle rental', driverAllowance: 'Driver-guide allowance', fuelLine: 'Fuel', otherFees: 'Other fees', total: 'Total amount', deposit: (p: number) => `Deposit (${p}%)`, balance: 'Balance', notSet: 'Amount sent by message',
    method: 'Payment method', number: 'Number', holder: 'Account holder', payRef: 'Reference to quote', depositFinal: 'Your booking becomes final once the deposit is received.',
    fuel: 'Fuel is included in the amount (tour, empty return and driving during visits). Entrance fees for visits and parks are paid by the client.', fuelEstimate: (a: string, l: string, d: string) => `Fuel calculated: ${a} (about ${l} L for ${d} km).`,
    cancel: 'Cancellation: possible under the procedure if the quote is accepted at least 15 calendar days before departure. Unused days are not refunded in case of early departure. Full terms: roadtrip.anabo.mg/en/annulation',
    change: 'After acceptance, a change of tour or dates is only possible in case of force majeure; during the stay, only by mutual agreement.',
    receiptNo: 'Receipt no.', paymentDetail: 'Payment details', paidOn: 'Payment date', receivedFrom: 'Received from', forQuote: 'For quote', kind: 'Type', amount: 'Amount', received: 'Amount received', txRef: 'Transaction reference', note: 'Note', mobileMoney: 'Mobile Money',
    kinds: { ACOMPTE: 'Deposit', SOLDE: 'Balance', AUTRE: 'Payment' } as Record<string, string>,
    quoteTotal: 'Quote amount', paidToDate: 'Total paid to date', remaining: 'Remaining', issuedBy: 'Receipt issued by', cancelled: 'CANCELLED', thanks: 'Thank you for your trust.',
    confirmed: 'Your booking is confirmed.', confirmedText: 'We have received your deposit: your trip is booked. We will be in touch with the final details before your departure.', depositOn: 'Deposit received on', summary: 'Payment summary', contact: 'Any question? Write to us or contact us on WhatsApp.',
  },
  it: {
    quote: 'Preventivo', receipt: 'Ricevuta di pagamento', reservation: 'Conferma di prenotazione',
    ref: 'Riferimento', issued: 'Emesso il', client: 'Cliente', trip: 'Il vostro viaggio', details: 'Dettaglio del preventivo', amounts: 'Importi', payment: 'Pagamento dell’acconto', conditions: 'Condizioni',
    name: 'Nome', email: 'E-mail', phone: 'Telefono', country: 'Paese', service: 'Servizio', circuit: 'Circuito', dates: 'Date', duration: 'Durata', travellers: 'Viaggiatori', vehicle: 'Veicolo', driver: 'Autista-guida',
    days: (n: number) => `${n} giorn${n > 1 ? 'i' : 'o'}`, adults: (a: number, c: number) => `${a} adult${a > 1 ? 'i' : 'o'}${c ? `, ${c} bambin${c > 1 ? 'i' : 'o'}` : ''}`,
    toDefine: 'da definire', vehicleRental: 'Noleggio del veicolo', driverAllowance: 'Indennità dell’autista-guida', fuelLine: 'Carburante', otherFees: 'Altre spese', total: 'Importo totale', deposit: (p: number) => `Acconto (${p}%)`, balance: 'Saldo', notSet: 'Importo comunicato via messaggio',
    method: 'Metodo di pagamento', number: 'Numero', holder: 'Intestatario', payRef: 'Causale da indicare', depositFinal: 'La prenotazione diventa definitiva al ricevimento dell’acconto.',
    fuel: 'Il carburante è compreso nell’importo (circuito, rientro a vuoto e spostamenti durante le visite). I biglietti d’ingresso alle visite e ai parchi sono a carico del cliente.', fuelEstimate: (a: string, l: string, d: string) => `Carburante calcolato: ${a} (circa ${l} L per ${d} km).`,
    cancel: 'Cancellazione: possibile secondo la procedura se il preventivo è accettato almeno 15 giorni di calendario prima della partenza. In caso di partenza anticipata, i giorni non usufruiti non sono rimborsati. Condizioni complete: roadtrip.anabo.mg/it/annulation',
    change: 'Dopo l’accettazione, un cambio di circuito o di date è possibile solo in caso di forza maggiore; durante il soggiorno, solo di comune accordo.',
    receiptNo: 'Ricevuta n.', paymentDetail: 'Dettaglio del pagamento', paidOn: 'Data del pagamento', receivedFrom: 'Ricevuto da', forQuote: 'Per il preventivo', kind: 'Tipo', amount: 'Importo', received: 'Importo incassato', txRef: 'Riferimento della transazione', note: 'Nota', mobileMoney: 'Mobile Money',
    kinds: { ACOMPTE: 'Acconto', SOLDE: 'Saldo', AUTRE: 'Pagamento' } as Record<string, string>,
    quoteTotal: 'Importo del preventivo', paidToDate: 'Totale pagato a oggi', remaining: 'Resta da pagare', issuedBy: 'Ricevuta emessa da', cancelled: 'ANNULLATA', thanks: 'Grazie per la vostra fiducia.',
    confirmed: 'La vostra prenotazione è confermata.', confirmedText: 'Abbiamo ricevuto il vostro acconto: il vostro viaggio è prenotato. Vi ricontatteremo per gli ultimi dettagli prima della partenza.', depositOn: 'Acconto ricevuto il', summary: 'Riepilogo dei pagamenti', contact: 'Domande? Scriveteci o contattateci su WhatsApp.',
  },
}

const FOOTER = [
  `${LEGAL_IDENTITY.name} · ${LEGAL_IDENTITY.legalName} · NIF ${LEGAL_IDENTITY.nif} · STAT ${LEGAL_IDENTITY.stat}`,
  `${LEGAL_IDENTITY.address} · WhatsApp ${OFFICIAL_CONTACT.whatsapp} · ${OFFICIAL_CONTACT.companyEmail} · roadtrip.anabo.mg`,
]

/** Tout ce qu'il faut pour fabriquer les documents d'une demande. */
export async function loadQuoteDocumentContext(quoteId: string) {
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) return null
  const [settings, payments, driver] = await Promise.all([
    getPaymentSettings(),
    prisma.quotePayment.findMany({ where: { quoteId }, orderBy: [{ paidAt: 'asc' }, { createdAt: 'asc' }] }).catch(() => []),
    quote.assignedDriverId ? prisma.driver.findUnique({ where: { id: quote.assignedDriverId }, select: { name: true, phone: true } }).catch(() => null) : null,
  ])
  const active = payments.filter((p) => !p.cancelledAt)
  // Acompte coché avant les paiements détaillés : compté comme payé
  const legacy = legacyDepositAmount(quote, active, depositAmount(quote.quoteTotalAmount, settings.depositPercent))
  const paid = active.filter((p) => p.currency === (quote.quoteCurrency || 'EUR')).reduce((sum, p) => sum + p.amount, 0) + legacy
  return { quote, settings, payments, active, paid, legacy, driver }
}
export type QuoteDocumentContext = NonNullable<Awaited<ReturnType<typeof loadQuoteDocumentContext>>>

function tripDays(q: QuoteDocumentContext['quote']) {
  if (q.selectedDurationDays) return q.selectedDurationDays
  if (q.startDate && q.endDate) return Math.round((q.endDate.getTime() - q.startDate.getTime()) / 86_400_000) + 1
  return null
}

function tripRows(w: PdfWriter, ctx: QuoteDocumentContext, lang: Lang, withDriver = false) {
  const t = COPY[lang]
  const q = ctx.quote
  const days = tripDays(q)
  w.rows([
    [t.service, SERVICE_TYPE_LABELS[effectiveServiceType(q)][lang]],
    [t.circuit, q.circuitTitle],
    [t.dates, q.startDate ? `${formatTripDate(q.startDate, lang)} -> ${q.endDate ? formatTripDate(q.endDate, lang) : t.toDefine}` : t.toDefine],
    [t.duration, days ? t.days(days) : null],
    [t.travellers, t.adults(q.adults, q.children)],
    [t.vehicle, q.vehicleLabel ? `${q.vehicleLabel}${q.vehicleCount > 1 ? ` x ${q.vehicleCount}` : ''}` : t.toDefine],
    ...(withDriver && ctx.driver ? ([[t.driver, `${ctx.driver.name}${ctx.driver.phone ? ` · ${ctx.driver.phone}` : ''}`]] as [string, string][]) : []),
  ])
}

function clientRows(w: PdfWriter, ctx: QuoteDocumentContext, lang: Lang) {
  const t = COPY[lang]
  const q = ctx.quote
  w.rows([
    [t.name, `${q.firstName} ${q.lastName}`.trim()],
    [t.email, q.email || null],
    [t.phone, q.phone || null],
    [t.country, q.country],
  ])
}

/** Devis PDF (langue du client). */
export async function buildQuotePdf(ctx: QuoteDocumentContext) {
  const lang = langOf(ctx.quote.locale)
  const t = COPY[lang]
  const q = ctx.quote
  const money = (n: number) => formatAmount(n, q.quoteCurrency, intl(lang))
  const w = await PdfWriter.create({ title: `${t.quote} ${q.reference}`, header: q.reference, footer: FOOTER })
  w.title(t.quote, `${t.ref} ${q.reference} · ${t.issued} ${formatMgDate(q.quoteSentAt || new Date(), lang)}`)
  w.section(t.client)
  clientRows(w, ctx, lang)
  w.section(t.trip)
  tripRows(w, ctx, lang)
  if (q.quoteDetails?.trim()) {
    w.section(t.details)
    w.text(q.quoteDetails, { size: 10 })
  }
  w.section(t.amounts)
  if (typeof q.quoteTotalAmount === 'number') {
    const deposit = depositAmount(q.quoteTotalAmount, ctx.settings.depositPercent)
    const lines: [string, string, ('strong' | 'accent')?][] = []
    if (q.vehicleAmount !== null || q.driverAmount !== null || q.fuelAmount !== null || q.otherAmount !== null) {
      if (q.vehicleAmount) lines.push([t.vehicleRental, money(q.vehicleAmount)])
      if (q.driverAmount) lines.push([t.driverAllowance, money(q.driverAmount)])
      if (q.fuelAmount) lines.push([t.fuelLine, money(q.fuelAmount)])
      if (q.otherAmount) lines.push([t.otherFees, money(q.otherAmount)])
    }
    lines.push([t.total, money(q.quoteTotalAmount), 'strong'])
    if (deposit !== null && ctx.settings.depositPercent > 0) {
      lines.push([t.deposit(ctx.settings.depositPercent), money(deposit), 'accent'])
      lines.push([t.balance, money(q.quoteTotalAmount - deposit)])
    }
    w.amounts(lines)
  } else {
    w.text(t.notSet, { color: MUTED })
  }
  if (ctx.settings.depositPercent > 0) {
    w.section(t.payment)
    w.rows([
      [t.method, ctx.settings.method],
      [t.number, ctx.settings.phoneNumber],
      [t.holder, ctx.settings.accountHolder],
      [t.payRef, q.reference],
    ])
    if (ctx.settings.instructions) w.text(ctx.settings.instructions, { size: 9.5, color: MUTED })
    w.text(t.depositFinal, { size: 9.5, font: w.bold })
  }
  w.section(t.conditions)
  let fuel = t.fuel
  try {
    const estimate = q.estimateDetails ? parseVehicleEstimateSnapshot(JSON.parse(q.estimateDetails))?.fuelEstimate : null
    if (estimate) {
      fuel += ' ' + t.fuelEstimate(
        formatAmount(estimate.totalCostMGA, 'MGA', intl(lang)),
        new Intl.NumberFormat(intl(lang), { maximumFractionDigits: 1 }).format(estimate.estimatedLitres),
        new Intl.NumberFormat(intl(lang)).format(estimate.totalDistanceKm),
      )
    }
  } catch {
    /* estimation illisible : mention générale seulement */
  }
  w.note(fuel)
  w.note(t.cancel)
  w.note(t.change)
  return w.finish()
}

/** Reçu PDF d'un paiement (langue du client). Un paiement annulé porte la mention « ANNULÉ ». */
export async function buildReceiptPdf(ctx: QuoteDocumentContext, paymentId: string) {
  const payment = ctx.payments.find((p) => p.id === paymentId)
  if (!payment) return null
  const lang = langOf(ctx.quote.locale)
  const t = COPY[lang]
  const q = ctx.quote
  const money = (n: number, cur = payment.currency) => formatAmount(n, cur, intl(lang))
  // Total payé jusqu'à ce paiement inclus (ordre chronologique)
  const index = ctx.active.findIndex((p) => p.id === payment.id)
  const paidToDate = index >= 0 ? ctx.active.slice(0, index + 1).filter((p) => p.currency === payment.currency).reduce((s, p) => s + p.amount, 0) + ctx.legacy : ctx.paid
  const w = await PdfWriter.create({ title: `${t.receipt} ${payment.receiptNumber}`, header: payment.receiptNumber, footer: FOOTER })
  w.title(t.receipt, `${t.receiptNo} ${payment.receiptNumber} · ${t.issued} ${formatMgDate(payment.createdAt, lang)}`)
  w.amounts([[`${t.kinds[payment.kind] || t.kinds.AUTRE} · ${formatMgDate(payment.paidAt, lang)}`, money(payment.amount), 'accent']])
  w.section(t.receivedFrom)
  clientRows(w, ctx, lang)
  w.section(t.paymentDetail)
  w.rows([
    [t.forQuote, `${q.reference}${q.circuitTitle ? ` · ${q.circuitTitle}` : ''}`],
    [t.paidOn, formatMgDate(payment.paidAt, lang)],
    [t.kind, t.kinds[payment.kind] || t.kinds.AUTRE],
    [t.amount, money(payment.amount)],
    [t.received, payment.receivedAmount && payment.receivedCurrency ? money(payment.receivedAmount, payment.receivedCurrency) : null],
    [t.method, payment.method === 'MOBILE_MONEY' ? t.mobileMoney : payment.method],
    [t.txRef, payment.reference],
    [t.note, payment.note],
  ])
  if (typeof q.quoteTotalAmount === 'number' && payment.currency === (q.quoteCurrency || 'EUR')) {
    w.section(t.summary)
    w.amounts([
      [t.quoteTotal, money(q.quoteTotalAmount)],
      [t.paidToDate, money(paidToDate), 'strong'],
      [t.remaining, money(Math.max(0, q.quoteTotalAmount - paidToDate)), 'accent'],
    ])
  }
  w.gap(6)
  w.text(`${t.issuedBy} ${payment.createdBy} · ${OFFICIAL_CONTACT.companyName}`, { size: 9, color: MUTED })
  w.text(t.thanks, { size: 10, font: w.italic })
  if (payment.cancelledAt) w.stamp(t.cancelled)
  return w.finish()
}

/** Confirmation de réservation PDF (une fois l'acompte reçu). */
export async function buildReservationPdf(ctx: QuoteDocumentContext) {
  const lang = langOf(ctx.quote.locale)
  const t = COPY[lang]
  const q = ctx.quote
  const money = (n: number) => formatAmount(n, q.quoteCurrency, intl(lang))
  const w = await PdfWriter.create({ title: `${t.reservation} ${q.reference}`, header: q.reference, footer: FOOTER })
  w.title(t.reservation, `${t.ref} ${q.reference} · ${t.issued} ${formatMgDate(new Date(), lang)}`)
  w.note(`${t.confirmed} ${t.confirmedText}`, { size: 10 })
  w.section(t.client)
  clientRows(w, ctx, lang)
  w.section(t.trip)
  tripRows(w, ctx, lang, true)
  if (typeof q.quoteTotalAmount === 'number') {
    w.section(t.summary)
    const lines: [string, string, ('strong' | 'accent')?][] = [[t.total, money(q.quoteTotalAmount)]]
    if (ctx.legacy && q.depositPaidAt) lines.push([`${t.depositOn} ${formatMgDate(q.depositPaidAt, lang)}`, money(ctx.legacy)])
    for (const p of ctx.active) lines.push([`${t.kinds[p.kind] || t.kinds.AUTRE} · ${formatMgDate(p.paidAt, lang)} · ${p.receiptNumber}`, formatAmount(p.amount, p.currency, intl(lang))])
    lines.push([t.remaining, money(Math.max(0, q.quoteTotalAmount - ctx.paid)), 'accent'])
    w.amounts(lines)
  }
  w.section(t.conditions)
  w.note(t.fuel)
  w.note(t.cancel)
  w.note(t.change)
  w.text(t.contact, { size: 9.5, color: MUTED })
  return w.finish()
}

/** Nom de fichier lisible pour le téléchargement. */
export function pdfFileName(kind: 'devis' | 'recu' | 'reservation', ctx: QuoteDocumentContext, receiptNumber?: string) {
  const lang = langOf(ctx.quote.locale)
  const label = { devis: { fr: 'Devis', en: 'Quote', it: 'Preventivo' }, recu: { fr: 'Recu', en: 'Receipt', it: 'Ricevuta' }, reservation: { fr: 'Reservation', en: 'Booking', it: 'Prenotazione' } }[kind][lang]
  return `ANABO-${label}-${receiptNumber || ctx.quote.reference}.pdf`
}
