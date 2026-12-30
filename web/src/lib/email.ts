import { BREAKDOWN_COPY, breakdownRows, toPublicBreakdown } from '@/lib/price-breakdown'
import { Resend } from 'resend'
import type { QuoteEstimateSnapshot } from '@/lib/pricing'
import type { FuelEstimateSnapshot, VehicleEstimateSnapshot } from '@/lib/trip-pricing'
import { signQuoteToken } from '@/lib/quote-token'
import { depositAmount, formatAmount, getPaymentSettings, type PaymentSettingsData } from '@/lib/payment-settings'
import { formatTimestamp, formatTripDate } from '@/lib/datetime'
import { OFFICIAL_CONTACT, phoneDigits } from '@/lib/contact'
import { prisma } from '@/lib/prisma'
import { LANGUAGE_LABEL, type TranslationTodo } from '@/lib/translation-status'
import { buildFollowUpMessage, buildThankYouMessage, type FollowUpQuote } from '@/lib/follow-up-message'

const resend = new Resend(process.env.RESEND_API_KEY)

const FROM_EMAIL = 'ANABO Roadtrip <contact@anabo.mg>'
const ADMIN_EMAIL = process.env.CONTACT_EMAIL || 'contact@anabo.mg'
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://roadtrip.anabo.mg'

type QuoteData = {
  id: string
  reference: string
  locale: string
  firstName: string
  lastName: string
  email: string
  phone: string
  country?: string | null
  circuitSlug?: string | null
  circuitTitle?: string | null
  startDate?: Date | null
  endDate?: Date | null
  adults: number
  children: number
  message?: string | null
  estimateDetails?: QuoteEstimateSnapshot | null
  vehicleEstimate?: VehicleEstimateSnapshot | null
  vehicleCode?: string | null
  vehicleLabel?: string | null
  pricingMode?: string | null
  pricingPackageName?: string | null
  vehicleCount?: number
  consecutiveCircuits?: number
  /** Date d'enregistrement de la demande (UTC en base). */
  createdAt?: Date | null
}

// Texte de la politique tarifaire à rappeler sur chaque devis.
const FUEL_NOTICE: Record<'fr' | 'en' | 'it', { base: string; estimate: (litres: string, distance: string, vehicles: number) => string; pending: (amount: string, litres: string, distance: string, vehicles: number) => string; manual: string }> = {
  fr: {
    base: 'Les tarifs comprennent la location du véhicule, l’indemnité chauffeur et le carburant, y compris pendant les éventuels jours de retour à vide. Les droits d’accès aux visites et les entrées de parcs restent à la charge du client.',
    estimate: (litres, distance, vehicles) => `Carburant compris : environ ${litres} L pour ${distance} km et ${vehicles} véhicule(s).`,
    pending: (amount, litres, distance, vehicles) => `Carburant estimé à ${amount} (environ ${litres} L pour ${distance} km et ${vehicles} véhicule(s)) : je l’ajouterai au montant dans le devis.`,
    manual: 'La distance exacte n’étant pas encore connue, je calculerai le carburant dans le devis.',
  },
  en: {
    base: 'Rates include vehicle rental, the driver allowance and fuel, including during any empty-return days. Entrance fees for visits and parks are paid by the client.',
    estimate: (litres, distance, vehicles) => `Fuel included: about ${litres} L for ${distance} km and ${vehicles} vehicle(s).`,
    pending: (amount, litres, distance, vehicles) => `Fuel estimated at ${amount} (about ${litres} L for ${distance} km and ${vehicles} vehicle(s)): I will add it to the amount in the quote.`,
    manual: 'As the exact distance is not yet known, I will calculate the fuel in the quote.',
  },
  it: {
    base: 'Le tariffe comprendono il noleggio del veicolo, l’indennità dell’autista e il carburante, anche durante gli eventuali giorni di rientro a vuoto. I biglietti d’ingresso alle visite e ai parchi sono a carico del cliente.',
    estimate: (litres, distance, vehicles) => `Carburante compreso: circa ${litres} L per ${distance} km e ${vehicles} veicolo/i.`,
    pending: (amount, litres, distance, vehicles) => `Carburante stimato a ${amount} (circa ${litres} L per ${distance} km e ${vehicles} veicolo/i): lo aggiungerò all’importo nel preventivo.`,
    manual: 'Poiché la distanza esatta non è ancora nota, calcolerò il carburante nel preventivo.',
  },
}

// Coordonnées officielles en pied de chaque e-mail client (l'expéditeur Resend reste contact@anabo.mg).
function contactFooterHtml(lang: 'fr' | 'en' | 'it') {
  const c = OFFICIAL_CONTACT
  const L = {
    fr: { driver: `${c.driverGuideName}, votre chauffeur-guide`, phone: 'Téléphone direct' },
    en: { driver: `${c.driverGuideName}, your driver-guide`, phone: 'Direct phone' },
    it: { driver: `${c.driverGuideName}, il vostro autista-guida`, phone: 'Telefono diretto' },
  }[lang]
  const sep = lang === 'fr' ? ' : ' : ': '
  return `
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0 12px;" />
      <p style="font-size: 12px; color: #6b7280; line-height: 1.6; margin: 0;">
        <strong>${c.companyName}</strong> · <a href="mailto:${c.companyEmail}" style="color: #6b7280;">${c.companyEmail}</a><br />
        ${L.driver} · ${L.phone}${sep}<a href="tel:+${phoneDigits(c.driverGuidePhone)}" style="color: #6b7280;">${c.driverGuidePhone}</a>
        · WhatsApp${sep}<a href="https://wa.me/${phoneDigits(c.whatsapp)}" style="color: #6b7280;">${c.whatsapp}</a>
        · <a href="mailto:${c.driverGuideEmail}" style="color: #6b7280;">${c.driverGuideEmail}</a>
      </p>`
}

/** Détail du prix pour le client (transparence totale) : mêmes lignes que sur le site. */
function breakdownEmailHtml(lang: 'fr' | 'en' | 'it', estimate?: VehicleEstimateSnapshot | null) {
  if (!estimate) return ''
  const { rows, total } = breakdownRows(toPublicBreakdown(estimate), lang)
  const t = BREAKDOWN_COPY[lang]
  const line = (label: string, amount: string, help?: string) =>
    `<tr><td style="padding: 6px 0; vertical-align: top;">${escapeHtml(label)}${help ? `<br/><span style="font-size: 12px; color: #64748b;">${escapeHtml(help)}</span>` : ''}</td><td style="padding: 6px 0 6px 12px; text-align: right; vertical-align: top; white-space: nowrap;"><strong>${escapeHtml(amount)}</strong></td></tr>`
  return `<div style="font-size: 14px; background: #f8f5ef; padding: 12px 14px; border-radius: 8px;">
      <p style="margin: 0 0 4px;"><strong>${escapeHtml(t.title)}</strong></p>
      <p style="margin: 0 0 6px; font-size: 13px; color: #475569;">${escapeHtml(t.intro)}</p>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px;">${rows.map((r) => line(r.label, r.amount, r.help)).join('')}
      <tr><td style="padding: 8px 0 0; border-top: 1px solid #e2e8f0;"><strong>${escapeHtml(t.total)}</strong></td><td style="padding: 8px 0 0 12px; border-top: 1px solid #e2e8f0; text-align: right;"><strong>${escapeHtml(total)}</strong></td></tr></table>
      <p style="margin: 6px 0 0; font-size: 12px; color: #64748b;">${escapeHtml(t.notIncluded)}</p>
    </div>`
}

function fuelHtml(lang: 'fr' | 'en' | 'it', estimate?: FuelEstimateSnapshot | null, included = true) {
  const intlLocale = lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR'
  const litres = estimate ? new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 1 }).format(estimate.estimatedLitres) : ''
  const distance = estimate ? new Intl.NumberFormat(intlLocale).format(estimate.totalDistanceKm) : ''
  const detail = !estimate
    ? FUEL_NOTICE[lang].manual
    : included
      ? FUEL_NOTICE[lang].estimate(litres, distance, estimate.vehicleCount)
      : FUEL_NOTICE[lang].pending(formatMoney(estimate.totalCostMGA, 'MGA'), litres, distance, estimate.vehicleCount)
  return `<p style="font-size: 13px; color: #78350f; background: #fef3c7; padding: 12px; border-radius: 6px;">⛽ ${escapeHtml(FUEL_NOTICE[lang].base)}<br/><strong>${escapeHtml(detail)}</strong></p>`
}

const RECEIVED_LABEL: Record<'fr' | 'en' | 'it', string> = {
  fr: 'Demande reçue le',
  en: 'Request received on',
  it: 'Richiesta ricevuta il',
}

function escapeHtml(unsafe: string | null | undefined): string {
  if (!unsafe) return ''
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Dates de voyage : formatées en UTC pour ne jamais décaler d'un jour.
function formatDate(date?: Date | null): string {
  return formatTripDate(date, 'fr')
}

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)
  } catch {
    return `${value.toLocaleString('fr-FR')} ${escapeHtml(currency)}`
  }
}

// Resend ne lève pas d'exception : il renvoie { data, error }
export type MailAttachment = { filename: string; content: Buffer }

/** Copie de l'e-mail client (table EmailMessage, script 0029). Ne bloque jamais l'envoi : table absente = rien. */
async function logClientMail(payload: { to: string; subject: string; html: string; attachments?: MailAttachment[] }, log: MailLog, outcome: { id?: string; error?: string }) {
  try {
    await prisma.emailMessage.create({
      data: {
        toEmail: payload.to.trim().toLowerCase().slice(0, 191),
        reference: log.reference?.slice(0, 32) || null,
        kind: log.kind.slice(0, 40),
        subject: payload.subject.slice(0, 255),
        html: payload.html,
        attachments: payload.attachments?.length ? payload.attachments.map((a) => a.filename).join(', ').slice(0, 500) : null,
        status: outcome.error ? 'ECHEC' : 'ENVOYE',
        error: outcome.error?.slice(0, 500) || null,
        resendId: outcome.id?.slice(0, 100) || null,
      },
    })
  } catch (err) {
    console.warn('[email] copie non enregistrée (script 0029 ?) :', err instanceof Error ? err.message : err)
  }
}

/** Type d'e-mail client (copie visible dans l'Admin) ; absent = e-mail interne, non copié. */
type MailLog = { kind: string; reference?: string | null }

async function sendMail(payload: {
  from: string
  to: string
  subject: string
  html: string
  replyTo?: string
  attachments?: MailAttachment[]
}, log?: MailLog) {
  const { data, error } = await resend.emails.send(payload)
  if (log) await logClientMail(payload, log, { id: data?.id, error: error?.message })
  if (error) throw new Error(`Resend: ${error.message}`)
}

function buildAdminEmail(data: QuoteData) {
  const estimate = data.estimateDetails
  const vehicleEstimate = data.vehicleEstimate

  const vehicleCost = vehicleEstimate
    ? typeof vehicleEstimate.vehicleCost === 'number'
      ? vehicleEstimate.vehicleCost
      : vehicleEstimate.pricePerDay * vehicleEstimate.days * vehicleEstimate.vehicleCount
    : 0

  const driverRatePerDay = vehicleEstimate
    ? typeof vehicleEstimate.driverRatePerDay === 'number'
      ? vehicleEstimate.driverRatePerDay
      : 30
    : 30

  const driverCost = vehicleEstimate
    ? typeof vehicleEstimate.driverCost === 'number'
      ? vehicleEstimate.driverCost
      : vehicleEstimate.days * driverRatePerDay * vehicleEstimate.vehicleCount
    : 0

  const emptyReturnDays = vehicleEstimate?.emptyReturn?.returnDays ?? 0
  const emptyReturnDestination = vehicleEstimate?.emptyReturn?.destinationLabel ?? null
  const emptyReturnVehicleCost = vehicleEstimate
    ? typeof vehicleEstimate.emptyReturn?.vehicleCost === 'number'
      ? vehicleEstimate.emptyReturn.vehicleCost
      : emptyReturnDays * vehicleEstimate.pricePerDay * vehicleEstimate.vehicleCount
    : 0
  const emptyReturnDriverCost = vehicleEstimate
    ? typeof vehicleEstimate.emptyReturn?.driverCost === 'number'
      ? vehicleEstimate.emptyReturn.driverCost
      : emptyReturnDays * driverRatePerDay * vehicleEstimate.vehicleCount
    : 0
  const emptyReturnTotal = vehicleEstimate
    ? typeof vehicleEstimate.emptyReturn?.total === 'number'
      ? vehicleEstimate.emptyReturn.total
      : emptyReturnVehicleCost + emptyReturnDriverCost
    : 0

  const estimateSection = vehicleEstimate ? `
    <hr />
    <h3>Estimation indicative (véhicule, chauffeur &amp; retour à vide)</h3>
    <p><strong>Total estimé :</strong> ${formatMoney(vehicleEstimate.total, vehicleEstimate.currency)}</p>
    <ul>
      <li>Véhicule : ${escapeHtml(vehicleEstimate.vehicleName)} [${escapeHtml(vehicleEstimate.vehicleCode)}], capacité ${vehicleEstimate.capacity} pers., ${vehicleEstimate.vehicleCount} véhicule(s)</li>
      <li>Location véhicule (${vehicleEstimate.days} j) : <strong>${formatMoney(vehicleCost, vehicleEstimate.currency)}</strong> (${formatMoney(vehicleEstimate.pricePerDay, vehicleEstimate.currency)} / j × ${vehicleEstimate.days} j × ${vehicleEstimate.vehicleCount} véhicule(s))</li>
      <li>Indemnité chauffeur (${vehicleEstimate.days} j) : <strong>${formatMoney(driverCost, vehicleEstimate.currency)}</strong> (${formatMoney(driverRatePerDay, vehicleEstimate.currency)} / j × ${vehicleEstimate.days} j × ${vehicleEstimate.vehicleCount} véhicule(s))</li>
      <li>Retour à vide Antananarivo${emptyReturnDestination ? ` (${escapeHtml(emptyReturnDestination)})` : ''} — ${emptyReturnDays} j : <strong>${formatMoney(emptyReturnTotal, vehicleEstimate.currency)}</strong>${emptyReturnDays > 0 ? ` [Véhicule : ${formatMoney(emptyReturnVehicleCost, vehicleEstimate.currency)} · Chauffeur : ${formatMoney(emptyReturnDriverCost, vehicleEstimate.currency)}]` : ''}</li>
      ${vehicleEstimate.indicativeOnly ? '<li>Tarif indicatif : confirmer disponibilité et saison.</li>' : ''}
      ${vehicleEstimate.fuelEstimate
        ? `<li>Carburant : <strong>${formatMoney(vehicleEstimate.fuelEstimate.totalCostMGA, 'MGA')}</strong>, environ ${vehicleEstimate.fuelEstimate.estimatedLitres} L pour ${vehicleEstimate.fuelEstimate.totalDistanceKm} km et ${vehicleEstimate.fuelEstimate.vehicleCount} véhicule(s). ${vehicleEstimate.fuelIncluded ? `Compris dans le total : <strong>${formatMoney(vehicleEstimate.fuelCost ?? 0, vehicleEstimate.currency)}</strong>.` : 'Pas encore ajouté au total : taux « 1 € = … Ar » à régler dans Parc et chauffeurs.'}</li>`
        : '<li>Carburant à calculer à la main dans la fiche (distance inconnue).</li>'}
      <li>Droits d’accès aux visites et entrées de parcs : à la charge du client.</li>
      ${vehicleEstimate.emptyReturn?.vehicleFerryNotIncluded ? '<li><strong>Véhicule embarqué vers Nosy Be</strong> : frais de bac du véhicule (Ankify ↔ Nosy Be) à ajouter au devis.</li>' : ''}
    </ul>
  ` : estimate ? `
    <hr />
    <h3>Estimation indicative recalculée</h3>
    <p><strong>Total estimé :</strong> ${formatMoney(estimate.finalPrice, estimate.currency)}</p>
    <ul>
      <li>Voyageurs : ${estimate.adults} adulte(s), ${estimate.children} enfant(s), ${estimate.people} au total</li>
      <li>Durée prise en compte : ${estimate.days} jour(s)</li>
      <li>${estimate.pricingMode === 'TOUR_INCLUDED' ? 'Prix global du circuit, véhicule inclus' : 'Base historique'} : ${formatMoney(estimate.baseTotal, estimate.currency)}${estimate.pricingMode === 'TOUR_INCLUDED' ? '' : ` (${formatMoney(estimate.basePricePerPerson, estimate.currency)} par personne)`}</li>
      ${estimate.vehicle ? `<li>Véhicule : ${escapeHtml(estimate.vehicle.label)} [clé ${escapeHtml(estimate.vehicle.code)}, option ${escapeHtml(estimate.vehicle.matchedOptionCode)}], capacité ${estimate.vehicle.capacity}, ${estimate.vehicle.vehiclesCharged} véhicule(s) facturé(s), location ${formatMoney(estimate.vehicle.total, estimate.currency)}</li>` : ''}
      ${estimate.package ? `<li>Package ${escapeHtml(estimate.package.name)} : ${estimate.package.items.map((item) => `${escapeHtml(item.name)} (${formatMoney(item.unitPrice, estimate.currency)} × ${item.quantity} = ${formatMoney(item.total, estimate.currency)})`).join(', ')} — total ${formatMoney(estimate.package.total, estimate.currency)}</li>` : ''}
      ${estimate.discounts.multiplex.percentage ? `<li>Réduction Multiplex : -${estimate.discounts.multiplex.percentage}% (−${formatMoney(estimate.discounts.multiplex.amount, estimate.currency)}) sur ${estimate.consecutiveCircuits} circuit(s) consécutif(s)</li>` : ''}
      ${estimate.discounts.fleet.percentage ? `<li>Réduction flotte : -${estimate.discounts.fleet.percentage}% (−${formatMoney(estimate.discounts.fleet.amount, estimate.currency)}) pour ${estimate.vehicleCount} véhicule(s)</li>` : ''}
      ${estimate.vehicle?.indicativeOnly ? '<li>Le tarif de location est indicatif : confirmer disponibilité et saison.</li>' : ''}
    </ul>
  ` : data.circuitSlug === 'sur-mesure' ? `
    <hr /><h3>Estimation indicative</h3>
    <p>Aucun tarif complet n’a pu être calculé. Véhicule sélectionné : ${data.vehicleCode ? `${escapeHtml(data.vehicleLabel)} [${escapeHtml(data.vehicleCode)}]` : 'aucun'}, ${data.vehicleCount || 1} véhicule(s), ${data.consecutiveCircuits || 1} circuit(s) consécutif(s). Vérifiez que le circuit et les clés techniques des véhicules disposent de tarifs configurés.</p>
  ` : ''
  const fuelAdminNote = vehicleEstimate
    ? ''
    : '<hr /><h3>Carburant (séparé du prix de location)</h3><p>Estimation à confirmer par Vonjy : distance du circuit, retour à vide ou nombre de véhicules non renseigné.</p>'
  return `
    <h2>Nouvelle demande de devis — ${escapeHtml(data.reference)}</h2>
    <p><strong>Langue :</strong> ${escapeHtml(data.locale.toUpperCase())}</p>
    ${data.createdAt ? `<p><strong>Reçue le :</strong> ${escapeHtml(formatTimestamp(data.createdAt, 'fr'))}</p>` : ''}
    <p><strong>Client :</strong> ${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}</p>
    <p><strong>E-mail :</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
    <p><strong>Téléphone :</strong> ${escapeHtml(data.phone)}</p>
    <p><strong>Pays :</strong> ${escapeHtml(data.country) || '—'}</p>
    <hr />
    <p><strong>Itinéraire :</strong> ${escapeHtml(data.circuitTitle) || escapeHtml(data.circuitSlug) || '—'}</p>
    <p><strong>Dates :</strong> ${formatDate(data.startDate)} → ${formatDate(data.endDate)}</p>
    <p><strong>Voyageurs :</strong> ${data.adults} adulte(s), ${data.children} enfant(s)</p>
    ${data.pricingMode ? `<p><strong>Mode tarifaire demandé :</strong> ${data.pricingMode === 'DAILY_CAR' ? 'Daily price car' : 'Tour price (included vehicle)'}</p>` : ''}
    ${data.pricingPackageName ? `<p><strong>Package demandé :</strong> ${escapeHtml(data.pricingPackageName)}</p>` : ''}
    <hr />
    <p><strong>Message :</strong></p>
    <p>${data.message ? escapeHtml(data.message).replace(/\n/g, '<br />') : '—'}</p>
    ${estimateSection}
    ${fuelAdminNote}
    <hr />
    <p><a href="${SITE_URL}/admin/demandes/${encodeURIComponent(data.id)}">Ouvrir la fiche administrative</a></p>
    <p style="color:#888;font-size:12px;">Référence : ${escapeHtml(data.reference)}</p>
  `
}

function clientQuoteUrl(d: QuoteData, lang: string) {
  return `${SITE_URL}/${lang}/devis/${encodeURIComponent(d.reference)}?token=${encodeURIComponent(signQuoteToken(d.id))}`
}

function buildClientEmail(data: QuoteData, depositPercent = 0) {
  const subjects: Record<string, string> = {
    fr: 'Votre demande de devis a bien été reçue',
    en: 'Your quote request has been received',
    it: 'La vostra richiesta di preventivo è stata ricevuta',
  }

  const bodies: Record<string, (d: QuoteData) => string> = {
    fr: (d) => `
      <p>Bonjour ${escapeHtml(d.firstName)},</p>
      <p>Merci pour votre demande de devis, et pour votre confiance. Je l’ai bien reçue.</p>
      <p><strong>Référence :</strong> ${escapeHtml(d.reference)}</p>
      ${d.createdAt ? `<p style="font-size: 13px; color: #475569;">${RECEIVED_LABEL.fr} ${escapeHtml(formatTimestamp(d.createdAt, 'fr'))}</p>` : ''}
      <p><a href="${clientQuoteUrl(d, 'fr')}">Suivre votre demande</a> · <a href="${SITE_URL}/fr/annulation">Conditions d’annulation et de remboursement</a></p>
      ${d.circuitTitle ? `<p><strong>Itinéraire :</strong> ${escapeHtml(d.circuitTitle)}</p>` : ''}
      <p>Moi et mon équipe vous répondrons sous 24 à 48 heures ouvrées, avec une proposition à votre mesure.</p>
      ${depositPercent > 0 ? `<p>Bon à savoir : la réservation se confirme avec un acompte de ${depositPercent} % du montant du devis.</p>` : ''}
      ${breakdownEmailHtml('fr', d.vehicleEstimate)}
      ${fuelHtml('fr', d.vehicleEstimate?.fuelEstimate, !!d.vehicleEstimate?.fuelIncluded)}
      <p>À très bientôt,<br />Vonjy – ANABO Roadtrip Madagascar</p>
      ${contactFooterHtml('fr')}
    `,
    en: (d) => `
      <p>Hello ${escapeHtml(d.firstName)},</p>
      <p>Thank you for your quote request, and for your trust. I have received it.</p>
      <p><strong>Reference:</strong> ${escapeHtml(d.reference)}</p>
      ${d.createdAt ? `<p style="font-size: 13px; color: #475569;">${RECEIVED_LABEL.en} ${escapeHtml(formatTimestamp(d.createdAt, 'en'))}</p>` : ''}
      <p><a href="${clientQuoteUrl(d, 'en')}">Track your request</a> · <a href="${SITE_URL}/en/annulation">Cancellation and refund policy</a></p>
      ${d.circuitTitle ? `<p><strong>Itinerary:</strong> ${escapeHtml(d.circuitTitle)}</p>` : ''}
      <p>My team and I will reply within 24 to 48 business hours, with a proposal tailored to you.</p>
      ${depositPercent > 0 ? `<p>Good to know: your booking is confirmed with a deposit of ${depositPercent}% of the quote amount.</p>` : ''}
      ${breakdownEmailHtml('en', d.vehicleEstimate)}
      ${fuelHtml('en', d.vehicleEstimate?.fuelEstimate, !!d.vehicleEstimate?.fuelIncluded)}
      <p>See you soon,<br />Vonjy – ANABO Roadtrip Madagascar</p>
      ${contactFooterHtml('en')}
    `,
    it: (d) => `
      <p>Buongiorno ${escapeHtml(d.firstName)},</p>
      <p>Grazie per la vostra richiesta di preventivo e per la vostra fiducia. L’ho ricevuta.</p>
      <p><strong>Riferimento:</strong> ${escapeHtml(d.reference)}</p>
      ${d.createdAt ? `<p style="font-size: 13px; color: #475569;">${RECEIVED_LABEL.it} ${escapeHtml(formatTimestamp(d.createdAt, 'it'))}</p>` : ''}
      <p><a href="${clientQuoteUrl(d, 'it')}">Seguite la vostra richiesta</a> · <a href="${SITE_URL}/it/annulation">Condizioni di cancellazione e rimborso</a></p>
      ${d.circuitTitle ? `<p><strong>Itinerario:</strong> ${escapeHtml(d.circuitTitle)}</p>` : ''}
      <p>Io e il mio team vi risponderemo entro 24-48 ore lavorative, con una proposta su misura per voi.</p>
      ${depositPercent > 0 ? `<p>Da sapere: la prenotazione si conferma con un acconto del ${depositPercent}% dell’importo del preventivo.</p>` : ''}
      ${breakdownEmailHtml('it', d.vehicleEstimate)}
      ${fuelHtml('it', d.vehicleEstimate?.fuelEstimate, !!d.vehicleEstimate?.fuelIncluded)}
      <p>A presto,<br />Vonjy – ANABO Roadtrip Madagascar</p>
      ${contactFooterHtml('it')}
    `,
  }

  return {
    subject: subjects[data.locale] || subjects.fr,
    html: (bodies[data.locale] || bodies.fr)(data),
  }
}

export async function sendQuoteEmails(data: QuoteData) {
  const errors: string[] = []

  try {
    await sendMail({
      from: FROM_EMAIL,
      to: ADMIN_EMAIL,
      replyTo: data.email,
      subject: `[ANABO] Nouvelle demande de devis — ${data.reference}`,
      html: buildAdminEmail(data),
    })
  } catch (err) {
    errors.push(`admin: ${err instanceof Error ? err.message : String(err)}`)
  }

  try {
    const clientEmail = buildClientEmail(data, (await getPaymentSettings()).depositPercent)
    await sendMail({
      from: FROM_EMAIL,
      to: data.email,
      replyTo: ADMIN_EMAIL,
      subject: clientEmail.subject,
      html: clientEmail.html,
    }, { kind: 'DEMANDE_RECUE', reference: data.reference })
  } catch (err) {
    errors.push(`client: ${err instanceof Error ? err.message : String(err)}`)
  }

  if (errors.length > 0) console.error('[email] Erreurs:', errors)
  return { ok: errors.length === 0, errors }
}

type StatusLocale = 'fr' | 'en' | 'it'

const STATUS_TEXTS: Record<
  StatusLocale,
  {
    quoteSubject: (ref: string) => string
    quoteIntro: string
    quoteButton: string
    quoteOutro: string
    cancellationNote: string
    confirmSubject: (ref: string) => string
    confirmBody1: string
    confirmBody2: string
    hello: string
    bye: string
    team: string
  }
> = {
  fr: {
    quoteSubject: (r) => `Votre devis ANABO Roadtrip est prêt (Réf: ${r})`,
    quoteIntro:
      'Nous avons le plaisir de vous informer que votre devis personnalisé pour votre voyage à Madagascar est prêt.',
    quoteButton: 'Consulter mon devis',
    quoteOutro: 'Vous pourrez le consulter et le confirmer directement depuis ce lien.',
    cancellationNote: 'Important : le délai d’annulation se calcule entre la date de votre confirmation et la date de départ. Un devis accepté à moins de 15 jours calendaires du départ ne peut pas être annulé dans le cadre de la procédure habituelle. En cas de départ anticipé, les jours non utilisés ne sont pas remboursés.',
    confirmSubject: (r) => `Votre voyage à Madagascar est confirmé ! (Réf: ${r})`,
    confirmBody1: 'Nous sommes ravis de confirmer votre réservation pour votre voyage à Madagascar.',
    confirmBody2: 'Nous avons hâte de vous accueillir et de vous faire découvrir notre belle île.',
    hello: 'Bonjour',
    bye: 'À très bientôt,',
    team: 'Vonjy – ANABO Roadtrip',
  },
  en: {
    quoteSubject: (r) => `Your ANABO Roadtrip quote is ready (Ref: ${r})`,
    quoteIntro:
      'We are pleased to let you know that your personalised quote for your trip to Madagascar is ready.',
    quoteButton: 'View my quote',
    quoteOutro: 'You can review and confirm it directly from this link.',
    cancellationNote: 'Important: the cancellation period runs from the date you confirm to the departure date. A quote accepted less than 15 calendar days before departure cannot be cancelled under the usual procedure. If you leave the trip early, unused days are not refunded.',
    confirmSubject: (r) => `Your trip to Madagascar is confirmed! (Ref: ${r})`,
    confirmBody1: 'We are delighted to confirm your booking for your trip to Madagascar.',
    confirmBody2: 'We look forward to welcoming you and showing you our beautiful island.',
    hello: 'Hello',
    bye: 'See you soon,',
    team: 'Vonjy – ANABO Roadtrip',
  },
  it: {
    quoteSubject: (r) => `Il vostro preventivo ANABO Roadtrip è pronto (Rif: ${r})`,
    quoteIntro:
      'Siamo lieti di informarvi che il vostro preventivo personalizzato per il viaggio in Madagascar è pronto.',
    quoteButton: 'Consultate il preventivo',
    quoteOutro: 'Potrete consultarlo e confermarlo direttamente da questo link.',
    cancellationNote: 'Importante: il termine di annullamento si calcola tra la data della conferma e la data di partenza. Un preventivo accettato a meno di 15 giorni di calendario dalla partenza non può essere annullato secondo la procedura abituale. In caso di partenza anticipata, i giorni non utilizzati non vengono rimborsati.',
    confirmSubject: (r) => `Il vostro viaggio in Madagascar è confermato! (Rif: ${r})`,
    confirmBody1: 'Siamo felici di confermare la vostra prenotazione per il viaggio in Madagascar.',
    confirmBody2: 'Non vediamo l’ora di accogliervi e di farvi scoprire la nostra bellissima isola.',
    hello: 'Buongiorno',
    bye: 'A presto,',
    team: 'Vonjy – ANABO Roadtrip',
  },
}

type DepositInfo = {
  settings: PaymentSettingsData
  total?: number | null
  currency?: string | null
  fuelEstimate?: FuelEstimateSnapshot | null
}

const DEPOSIT_TEXTS = {
  fr: {
    required: (p: number, amount: string | null) => `Un acompte de ${p} % du montant total du devis${amount ? `, soit <strong>${amount}</strong>,` : ''} est requis pour confirmer votre réservation.`,
    how: (method: string, phone: string, holder: string | null) => `Paiement par <strong>${method}</strong> au <strong>${phone}</strong>${holder ? ` (titulaire : <strong>${holder}</strong>)` : ''}.`,
    ref: (r: string) => `Merci d’indiquer la référence <strong>${r}</strong> comme motif du paiement.`,
    confirmed: 'Votre réservation devient définitive à réception de l’acompte.',
  },
  en: {
    required: (p: number, amount: string | null) => `A deposit of ${p}% of the total quote${amount ? `, i.e. <strong>${amount}</strong>,` : ''} is required to confirm your booking.`,
    how: (method: string, phone: string, holder: string | null) => `Payment by <strong>${method}</strong> to <strong>${phone}</strong>${holder ? ` (account holder: <strong>${holder}</strong>)` : ''}.`,
    ref: (r: string) => `Please use the reference <strong>${r}</strong> as the payment description.`,
    confirmed: 'Your booking becomes final once the deposit has been received.',
  },
  it: {
    required: (p: number, amount: string | null) => `Per confermare la prenotazione è richiesto un acconto del ${p}% dell’importo totale del preventivo${amount ? `, pari a <strong>${amount}</strong>` : ''}.`,
    how: (method: string, phone: string, holder: string | null) => `Pagamento tramite <strong>${method}</strong> al numero <strong>${phone}</strong>${holder ? ` (intestatario: <strong>${holder}</strong>)` : ''}.`,
    ref: (r: string) => `Indicate il riferimento <strong>${r}</strong> come causale del pagamento.`,
    confirmed: 'La prenotazione diventa definitiva al ricevimento dell’acconto.',
  },
}

function depositHtml(lang: 'fr' | 'en' | 'it', reference: string, deposit?: DepositInfo, confirmed = false) {
  if (!deposit || deposit.settings.depositPercent <= 0) return ''
  const t = DEPOSIT_TEXTS[lang]
  const s = deposit.settings
  const amount = depositAmount(deposit.total, s.depositPercent)
  const intl = lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR'
  const amountText = amount ? formatAmount(amount, deposit.currency, intl) : null
  return `
      <div style="margin: 20px 0; padding: 14px 16px; border-radius: 8px; background: #eff6ff; color: #1E4A3F; font-size: 14px; line-height: 1.6;">
        <p style="margin: 0 0 6px;">${t.required(s.depositPercent, amountText)}</p>
        <p style="margin: 0 0 6px;">${t.how(escapeHtml(s.method), escapeHtml(s.phoneNumber), s.accountHolder ? escapeHtml(s.accountHolder) : null)}</p>
        <p style="margin: 0;">${t.ref(escapeHtml(reference))}${s.instructions ? `<br/>${escapeHtml(s.instructions)}` : ''}</p>
        ${confirmed ? `<p style="margin: 6px 0 0;"><strong>${t.confirmed}</strong></p>` : ''}
      </div>`
}

export async function sendQuoteStatusEmail(
  to: string,
  firstName: string,
  status: string,
  reference: string,
  token?: string,
  locale: string = 'fr',
  deposit?: DepositInfo,
  attachments?: MailAttachment[],
) {
  const lang: StatusLocale = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = STATUS_TEXTS[lang]

  let subject = ''
  let html = ''

  if (status === 'DEVIS_ENVOYE') {
    if (!token) throw new Error('Jeton manquant pour le lien du devis')
    const quoteUrl = `${SITE_URL}/${lang}/devis/${encodeURIComponent(reference)}?token=${encodeURIComponent(token)}`
    subject = t.quoteSubject(reference)
    html = `
      <p>${t.hello} ${escapeHtml(firstName)},</p>
      <p>${t.quoteIntro}</p>
      <p style="margin: 30px 0;">
        <a href="${quoteUrl}" style="background-color: #D2540F; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
          ${t.quoteButton}
        </a>
      </p>
      <p>${t.quoteOutro}</p>
      ${depositHtml(lang, reference, deposit)}
      ${fuelHtml(lang, deposit?.fuelEstimate)}
      <p style="font-size: 13px; color: #92400e; background: #fffbeb; padding: 12px; border-radius: 6px;">${t.cancellationNote}</p>
      <p>${t.bye}<br/>${t.team}</p>
      ${contactFooterHtml(lang)}
    `
  } else if (status === 'CONFIRME') {
    subject = t.confirmSubject(reference)
    html = `
      <p>${t.hello} ${escapeHtml(firstName)},</p>
      <p>${t.confirmBody1}</p>
      ${deposit?.settings && !deposit.settings.depositPercent ? '' : depositHtml(lang, reference, deposit, true)}
      <p>${t.confirmBody2}</p>
      <p>${t.bye}<br/>${t.team}</p>
      ${contactFooterHtml(lang)}
    `
  }

  if (!subject) return

  await sendMail({ from: FROM_EMAIL, to, subject, html, ...(attachments?.length ? { attachments } : {}) }, { kind: `STATUT_${status}`, reference })
}

export async function sendNewUserEmail(
  to: string,
  name: string,
  password: string,
  role: string,
) {
  const subject = `Vos accès à l'administration ANABO Roadtrip`
  const html = `
    <p>Bonjour ${escapeHtml(name)},</p>
    <p>Un compte administrateur vient d'être créé pour vous sur le site ANABO Roadtrip.</p>
    <p>Voici vos identifiants de connexion :</p>
    <ul>
      <li><strong>Email :</strong> ${escapeHtml(to)}</li>
      <li><strong>Mot de passe temporaire :</strong> <code>${escapeHtml(password)}</code></li>
      <li><strong>Rôle :</strong> ${escapeHtml(role)}</li>
    </ul>
    <p>Pour des raisons de sécurité, nous vous recommandons de changer ce mot de passe dès votre première connexion.</p>
    <p style="margin: 30px 0;">
      <a href="${SITE_URL}/admin/login" style="background-color: #13302A; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
        Se connecter à l'administration
      </a>
    </p>
    <p>À très bientôt,<br/>L'équipe ANABO Roadtrip</p>
  `

  await sendMail({ from: FROM_EMAIL, to, subject, html })
}

const DEPOSIT_RECEIVED = {
  fr: { subject: (r: string) => `Acompte reçu — votre voyage est réservé (Réf : ${r})`, hello: 'Bonjour', body: 'Nous avons bien reçu votre acompte. Votre réservation est désormais définitive.', next: 'Nous reviendrons vers vous pour les derniers détails avant le départ.', bye: 'À très bientôt,', team: "L'équipe ANABO Roadtrip Madagascar" },
  en: { subject: (r: string) => `Deposit received — your trip is booked (Ref: ${r})`, hello: 'Hello', body: 'We have received your deposit. Your booking is now final.', next: 'We will be in touch with the final details before your departure.', bye: 'See you soon,', team: 'The ANABO Roadtrip Madagascar team' },
  it: { subject: (r: string) => `Acconto ricevuto — il vostro viaggio è prenotato (Rif: ${r})`, hello: 'Buongiorno', body: 'Abbiamo ricevuto il vostro acconto. La prenotazione è ora definitiva.', next: 'Vi ricontatteremo per gli ultimi dettagli prima della partenza.', bye: 'A presto,', team: 'Il team ANABO Roadtrip Madagascar' },
}

/** E-mail au client lorsque l'administrateur marque l'acompte comme reçu. */
export async function sendDepositReceivedEmail(to: string, firstName: string, reference: string, locale: string = 'fr') {
  const lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = DEPOSIT_RECEIVED[lang]
  await sendMail({
    from: FROM_EMAIL,
    to,
    subject: t.subject(reference),
    html: `
      <p>${t.hello} ${escapeHtml(firstName)},</p>
      <p>${t.body}</p>
      <p>${t.next}</p>
      <p>${t.bye}<br/>${t.team}</p>
      ${contactFooterHtml(lang)}
    `,
  }, { kind: 'ACOMPTE', reference })
}

/** E-mail à l'équipe : le client a accepté son devis en ligne (acompte attendu). */
export async function sendClientAcceptedAdminEmail(data: {
  id: string
  reference: string
  firstName: string
  lastName: string
  email: string
  phone: string
  acceptedAt: Date
  depositPercent: number
  depositText: string | null
}) {
  await sendMail({
    from: FROM_EMAIL,
    to: ADMIN_EMAIL,
    replyTo: data.email,
    subject: `[ANABO] Devis accepté en ligne — ${data.reference}`,
    html: `
      <h2>Devis accepté par le client — ${escapeHtml(data.reference)}</h2>
      <p><strong>${escapeHtml(data.firstName)} ${escapeHtml(data.lastName)}</strong> a confirmé son devis le
      ${escapeHtml(formatTimestamp(data.acceptedAt, 'fr'))}.</p>
      <p>Acompte attendu : ${data.depositPercent} %${data.depositText ? ` — <strong>${escapeHtml(data.depositText)}</strong>` : ' (montant total du devis non renseigné dans l’admin)'}.</p>
      <p>Contact : ${escapeHtml(data.email)} · ${escapeHtml(data.phone)}</p>
      <p><a href="${SITE_URL}/admin/demandes/${encodeURIComponent(data.id)}">Ouvrir la fiche et suivre l’acompte</a></p>
    `,
  })
}
/** Modification du voyage proposée au client (circuit, dates, montant) : lien pour l'accepter. */
export async function sendTripModificationEmail(data: {
  to: string
  firstName: string
  reference: string
  token: string
  locale?: string
  kind: 'FORCE_MAJEURE' | 'PENDANT_SEJOUR'
  reason: string
  before: string
  after: string
  amountLine?: string | null
}) {
  const lang: 'fr' | 'en' | 'it' = data.locale === 'en' || data.locale === 'it' ? data.locale : 'fr'
  const T = {
    fr: {
      subject: `Modification de votre voyage – ${data.reference}`,
      hello: 'Bonjour',
      intro: data.kind === 'FORCE_MAJEURE'
        ? 'En raison d’un cas de force majeure, je vous propose la modification suivante de votre voyage :'
        : 'Comme convenu ensemble pendant votre séjour, voici la modification de votre voyage :',
      reason: 'Motif', before: 'Avant', after: 'Après',
      cta: 'Voir et accepter la modification',
      outro: 'La modification s’applique dès que vous l’acceptez depuis votre page de suivi. Votre première acceptation du devis reste la référence pour les conditions d’annulation.',
      bye: 'À très bientôt,', team: 'Vonjy – ANABO Roadtrip',
    },
    en: {
      subject: `Change to your trip – ${data.reference}`,
      hello: 'Hello',
      intro: data.kind === 'FORCE_MAJEURE'
        ? 'Due to force majeure, I am proposing the following change to your trip:'
        : 'As agreed together during your stay, here is the change to your trip:',
      reason: 'Reason', before: 'Before', after: 'After',
      cta: 'View and accept the change',
      outro: 'The change applies as soon as you accept it from your tracking page. Your first acceptance of the quote remains the reference for the cancellation terms.',
      bye: 'See you soon,', team: 'Vonjy – ANABO Roadtrip',
    },
    it: {
      subject: `Modifica del vostro viaggio – ${data.reference}`,
      hello: 'Buongiorno',
      intro: data.kind === 'FORCE_MAJEURE'
        ? 'A causa di un caso di forza maggiore, vi propongo la seguente modifica del viaggio:'
        : 'Come concordato insieme durante il soggiorno, ecco la modifica del vostro viaggio:',
      reason: 'Motivo', before: 'Prima', after: 'Dopo',
      cta: 'Vedete e accettate la modifica',
      outro: 'La modifica si applica non appena la accettate dalla vostra pagina di monitoraggio. La vostra prima accettazione del preventivo resta il riferimento per le condizioni di cancellazione.',
      bye: 'A presto,', team: 'Vonjy – ANABO Roadtrip',
    },
  }[lang]
  const url = `${SITE_URL}/${lang}/devis/${encodeURIComponent(data.reference)}?token=${encodeURIComponent(data.token)}`
  const html = `
    <p>${T.hello} ${escapeHtml(data.firstName)},</p>
    <p>${T.intro}</p>
    <table style="border-collapse: collapse; margin: 16px 0; font-size: 14px;">
      <tr><td style="padding: 6px 12px 6px 0; color: #6b7280;">${T.reason}</td><td style="padding: 6px 0;">${escapeHtml(data.reason)}</td></tr>
      <tr><td style="padding: 6px 12px 6px 0; color: #6b7280;">${T.before}</td><td style="padding: 6px 0;">${escapeHtml(data.before)}</td></tr>
      <tr><td style="padding: 6px 12px 6px 0; color: #6b7280;">${T.after}</td><td style="padding: 6px 0; font-weight: bold;">${escapeHtml(data.after)}</td></tr>
      ${data.amountLine ? `<tr><td></td><td style="padding: 6px 0;">${escapeHtml(data.amountLine)}</td></tr>` : ''}
    </table>
    <p style="margin: 28px 0;">
      <a href="${url}" style="background-color: #D2540F; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">${T.cta}</a>
    </p>
    <p style="font-size: 13px; color: #374151;">${T.outro}</p>
    <p>${T.bye}<br/>${T.team}</p>
    ${contactFooterHtml(lang)}
  `
  await sendMail({ from: FROM_EMAIL, to: data.to, subject: T.subject, html }, { kind: 'MODIFICATION', reference: data.reference })
}


const PAYMENT_RECEIVED = {
  fr: { subject: (r: string, n: string) => `Paiement reçu — reçu ${n} (Réf : ${r})`, hello: 'Bonjour', body: (a: string) => `Nous avons bien reçu votre paiement de <strong>${a}</strong>. Vous trouverez votre reçu en pièce jointe.`, booked: 'Votre acompte est réglé : votre réservation est désormais définitive. La confirmation de réservation est également jointe.', remaining: (a: string) => `Reste à payer : <strong>${a}</strong>.`, settled: 'Votre voyage est entièrement réglé.', link: 'Retrouvez vos documents à tout moment sur votre page de suivi :', button: 'Voir ma demande', bye: 'Merci pour votre confiance,', team: "L'équipe ANABO Roadtrip Madagascar" },
  en: { subject: (r: string, n: string) => `Payment received — receipt ${n} (Ref: ${r})`, hello: 'Hello', body: (a: string) => `We have received your payment of <strong>${a}</strong>. Your receipt is attached.`, booked: 'Your deposit is paid: your booking is now final. The booking confirmation is also attached.', remaining: (a: string) => `Remaining: <strong>${a}</strong>.`, settled: 'Your trip is fully paid.', link: 'Your documents are available at any time on your tracking page:', button: 'View my request', bye: 'Thank you for your trust,', team: 'The ANABO Roadtrip Madagascar team' },
  it: { subject: (r: string, n: string) => `Pagamento ricevuto — ricevuta ${n} (Rif: ${r})`, hello: 'Buongiorno', body: (a: string) => `Abbiamo ricevuto il vostro pagamento di <strong>${a}</strong>. In allegato trovate la ricevuta.`, booked: 'Il vostro acconto è saldato: la prenotazione è ora definitiva. In allegato trovate anche la conferma di prenotazione.', remaining: (a: string) => `Resta da pagare: <strong>${a}</strong>.`, settled: 'Il vostro viaggio è interamente saldato.', link: 'Trovate i vostri documenti in qualsiasi momento sulla vostra pagina di monitoraggio:', button: 'Vedete la vostra richiesta', bye: 'Grazie per la vostra fiducia,', team: 'Il team ANABO Roadtrip Madagascar' },
}

/** E-mail au client après l'enregistrement d'un paiement : reçu PDF (+ confirmation de réservation si l'acompte vient d'être atteint). */
export async function sendPaymentReceivedEmail(data: {
  to: string
  firstName: string
  reference: string
  locale: string
  token: string
  amountText: string
  receiptNumber: string
  remainingText: string | null
  bookedNow: boolean
  attachments: MailAttachment[]
}) {
  const lang = data.locale === 'en' || data.locale === 'it' ? data.locale : 'fr'
  const t = PAYMENT_RECEIVED[lang]
  const url = `${SITE_URL}/${lang}/devis/${encodeURIComponent(data.reference)}?token=${encodeURIComponent(data.token)}`
  await sendMail({
    from: FROM_EMAIL,
    to: data.to,
    subject: t.subject(data.reference, data.receiptNumber),
    attachments: data.attachments,
    html: `
      <p>${t.hello} ${escapeHtml(data.firstName)},</p>
      <p>${t.body(escapeHtml(data.amountText))}</p>
      ${data.bookedNow ? `<p><strong>${t.booked}</strong></p>` : ''}
      <p>${data.remainingText ? t.remaining(escapeHtml(data.remainingText)) : t.settled}</p>
      <p>${t.link}</p>
      <p style="margin: 24px 0;"><a href="${url}" style="background-color: #D2540F; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">${t.button}</a></p>
      <p>${t.bye}<br/>${t.team}</p>
      ${contactFooterHtml(lang)}
    `,
  }, { kind: 'PAIEMENT', reference: data.reference })
}

/** E-mail à l'équipe : un client a déposé un document depuis son lien de suivi. */
export async function sendClientDocumentAdminEmail(data: { quoteId: string; reference: string; clientName: string; kindLabel: string }) {
  await sendMail({
    from: FROM_EMAIL,
    to: ADMIN_EMAIL,
    subject: `Document reçu — ${data.reference} (${data.kindLabel})`,
    html: `
      <p>${escapeHtml(data.clientName)} a envoyé un document depuis son lien de suivi : <strong>${escapeHtml(data.kindLabel)}</strong>.</p>
      <p style="margin: 24px 0;"><a href="${SITE_URL}/admin/demandes/${encodeURIComponent(data.quoteId)}#documents" style="background-color: #13302A; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Voir le document</a></p>
      <p style="font-size: 13px; color: #6b7280;">S’il s’agit d’une preuve de paiement, vérifiez la réception puis enregistrez le paiement dans « Paiements et reçus ».</p>
    `,
  })
}

/**
 * Relance automatique d'une demande incomplète (règle « sans nouvelles », quote-expiry) :
 * ce qui manque, dans la langue du client, avec le lien de suivi. Réponse directe à l'équipe.
 */
export async function sendFollowUpEmail(q: FollowUpQuote & { id: string; email: string }) {
  const m = buildFollowUpMessage(q)
  const url = `${SITE_URL}/${m.lang}/devis/${encodeURIComponent(q.reference)}?token=${encodeURIComponent(signQuoteToken(q.id))}`
  await sendMail({
    from: FROM_EMAIL,
    to: q.email,
    replyTo: ADMIN_EMAIL,
    subject: m.subject,
    html: `
      <p>${escapeHtml(m.hello)}</p>
      <p>${escapeHtml(m.intro)}</p>
      <ul>${m.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      <p>${escapeHtml(m.outro)}</p>
      <p style="margin: 24px 0;">
        <a href="${url}" style="background-color: #13302A; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">${escapeHtml(m.link)}</a>
      </p>
      <p>${escapeHtml(m.bye)}<br/>${escapeHtml(m.sign)}</p>
      ${contactFooterHtml(m.lang)}
    `,
  }, { kind: 'RELANCE', reference: q.reference })
}

/** Lettre de remerciement au client, le lendemain du retour (règle automatique, quote-expiry). */
export async function sendThankYouEmail(q: { reference: string; firstName: string; email: string; locale?: string | null; circuitTitle?: string | null }) {
  const m = buildThankYouMessage(q)
  await sendMail({
    from: FROM_EMAIL,
    to: q.email,
    replyTo: ADMIN_EMAIL,
    subject: m.subject,
    html: `
      <p>${escapeHtml(m.hello)}</p>
      ${m.lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}
      <p>${escapeHtml(m.testimonial)}<br/><a href="${SITE_URL}/${m.lang}/compte">${escapeHtml(m.testimonialLink)}</a></p>
      <p>${escapeHtml(m.bye)}<br/>${escapeHtml(m.sign)}</p>
      ${contactFooterHtml(m.lang)}
    `,
  }, { kind: 'REMERCIEMENT', reference: q.reference })
}

/**
 * E-mail à l'équipe (contact@anabo.mg) : pages Sanity à aligner dans les autres langues
 * (« Pages à aligner »), avec ce qu'il faut faire. Envoyé par le rappel quotidien (cron admin-reminders).
 * Toujours à contact@anabo.mg (demande de Vonjy), même si CONTACT_EMAIL pointe ailleurs.
 */
const TRANSLATION_ALERT_EMAIL = 'contact@anabo.mg'
export async function sendTranslationTodosEmail(todos: TranslationTodo[], options: { gmailHelp?: boolean } = {}) {
  if (!todos.length) return
  const lang = (code: string) => LANGUAGE_LABEL[code] || code.toUpperCase()
  const link = (href: string, label: string) => `<a href="${escapeHtml(href)}" style="color: #13302A;">${escapeHtml(label)}</a>`
  const rows = todos.map((t) => {
    const ref = t.updated[0]
    const behind = t.behind.map((v) => link(v.studioUrl, `Ouvrir ${lang(v.language)} dans Studio`)).join(' · ')
    return `
      <li style="margin: 0 0 14px;">
        <strong>${escapeHtml(t.title)}</strong><br/>
        Modifiée : ${escapeHtml(lang(ref.language))} (${escapeHtml(formatTimestamp(ref.updatedAt))})<br/>
        À mettre à jour : ${escapeHtml(t.behind.map((v) => lang(v.language)).join(', '))}<br/>
        ${link(ref.studioUrl, `Voir ${lang(ref.language)} (modifiée)`)} · ${behind}
      </li>`
  }).join('')
  await sendMail({
    from: FROM_EMAIL,
    to: TRANSLATION_ALERT_EMAIL,
    subject: `Pages à aligner : ${todos.length} page(s) à mettre à jour dans les autres langues`,
    html: `
      <p>Bonjour,</p>
      <p>${todos.length === 1 ? 'Une page a été modifiée' : `${todos.length} pages ont été modifiées`} dans une langue de Sanity depuis plus d’une heure (texte, image, bloc ajouté, déplacé ou masqué…), sans que les autres langues soient mises à jour :</p>
      <ul style="padding-left: 18px;">${rows}</ul>
      <p><strong>Ce qu’il faut faire</strong>, pour chaque page :</p>
      <ol style="padding-left: 18px;">
        <li>Ouvrez la version modifiée pour voir ce qui a changé.</li>
        <li>Faites la même modification dans chaque langue à mettre à jour, puis Publish. Publiez les langues dans la même heure : la page disparaît alors d’elle-même de la liste.</li>
        <li>Plus rapide : dans l’Admin, « Préparer l’alignement automatique » reporte la modification dans un brouillon de chaque autre langue (sans traduire). Relisez, traduisez les textes signalés, puis Publish.</li>
        <li>Si la modification ne concernait qu’une langue (une faute corrigée, par exemple), cliquez sur « Rien à reporter ».</li>
      </ol>
      <p style="margin: 24px 0;"><a href="${SITE_URL}/admin/traductions#tr-a-aligner" style="background-color: #13302A; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Ouvrir « Pages à aligner »</a></p>
      ${options.gmailHelp ? GMAIL_SETUP_HTML : ''}
      <p style="font-size: 13px; color: #6b7280;">Ce rappel est envoyé chaque matin tant qu’il reste des pages à aligner.</p>
    `,
  })
}

/**
 * Guide joint au premier e-mail « Pages à aligner » : lire et envoyer contact@anabo.mg depuis Gmail.
 * Serveur de la boîte : mail.anabo.mg (IMAP 993 SSL, SMTP 465 SSL). Gmail arrête la récupération POP
 * (« Consulter d'autres comptes ») : on passe par l'application Gmail en IMAP, ou par un transfert DirectAdmin.
 */
const GMAIL_SETUP_HTML = `
  <div style="margin: 28px 0; padding: 16px 18px; border: 1px solid #d1d5db; border-radius: 8px; background-color: #f9fafb;">
    <p style="margin: 0 0 10px;"><strong>Lire contact@anabo.mg dans Gmail</strong> (envoyé une seule fois)</p>
    <p style="margin: 0 0 6px;"><strong>1. Sur le téléphone, avec l’application Gmail</strong> (Android ou iPhone) :</p>
    <ol style="padding-left: 18px; margin: 0 0 12px;">
      <li>Photo de profil en haut à droite → « Ajouter un autre compte » → « Autre ».</li>
      <li>Adresse : contact@anabo.mg, puis « Configuration manuelle » → type de compte « Personnel (IMAP) ».</li>
      <li>Mot de passe : celui de la boîte contact@anabo.mg (DirectAdmin → E-mail Manager → E-mail Accounts ; « Change » s’il est oublié).</li>
      <li>Serveur entrant : mail.anabo.mg, port 993, sécurité SSL/TLS, nom d’utilisateur contact@anabo.mg.</li>
      <li>Serveur sortant : mail.anabo.mg, port 465, sécurité SSL/TLS, même nom d’utilisateur et même mot de passe.</li>
    </ol>
    <p style="margin: 0 0 6px;"><strong>2. Pour recevoir aussi les messages dans une boîte Gmail sur l’ordinateur :</strong></p>
    <ol style="padding-left: 18px; margin: 0 0 12px;">
      <li>DirectAdmin → E-mail Manager → Forwarders → « Create Forwarder ».</li>
      <li>Forwarder : contact ; destination : votre adresse Gmail. Une copie de chaque message arrive alors dans Gmail.</li>
      <li>Si DirectAdmin refuse (la boîte contact existe déjà) : Webmail → Paramètres → Filtres → nouveau filtre « Tous les messages », action « Envoyer une copie à » votre adresse Gmail.</li>
      <li>Pour répondre, utilisez l’application Gmail du téléphone (compte contact@anabo.mg) ou le webmail (DirectAdmin → Webmail) : la réponse part bien de contact@anabo.mg.</li>
    </ol>
    <p style="margin: 0; font-size: 13px; color: #6b7280;">À éviter : « Consulter d’autres comptes » (POP) dans les paramètres de Gmail. Google arrête cette fonction, ainsi que Gmailify.</p>
  </div>`
