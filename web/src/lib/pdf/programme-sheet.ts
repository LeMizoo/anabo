import { LEGAL_IDENTITY, OFFICIAL_CONTACT } from '@/lib/contact'
import { PdfWriter, MUTED } from '@/lib/pdf/pdf-writer'
import { formatAmount } from '@/lib/payment-settings'
import { calculateQuoteAmount } from '@/lib/quote-amount'
import { circuitParks } from '@/lib/mnp-parks'
import { getCatalog } from '@/lib/content'
import { BREAKDOWN_COPY } from '@/lib/price-breakdown'
import { SITE_URL } from '@/lib/site'
import type { QuoteDocumentContext } from '@/lib/pdf/quote-documents'
import type { QuoteProgrammeData } from '@/lib/quote-programme'

/**
 * Programme personnalisé (PDF) d'une demande, dans la langue du client : jours choisis par l'équipe,
 * dates du voyage, parcours, parcs, montant détaillé (retour à vide et kilomètres du carburant compris).
 */
type Lang = 'fr' | 'en' | 'it'
const langOf = (locale: string | null | undefined): Lang => (locale === 'en' || locale === 'it' ? locale : 'fr')
const INTL: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', it: 'it-IT' }
const DAY_MS = 86_400_000

const COPY = {
  fr: {
    doc: 'Programme personnalisé', preparedFor: 'Préparé pour', ref: 'Référence', essentials: 'Votre voyage', dates: 'Dates', toDefine: 'à définir', duration: 'Durée',
    days: (n: number) => `${n} jour${n > 1 ? 's' : ''}`, travellers: 'Voyageurs', adults: (a: number, c: number) => `${a} adulte${a > 1 ? 's' : ''}${c ? `, ${c} enfant${c > 1 ? 's' : ''}` : ''}`,
    vehicle: 'Véhicule', route: 'Parcours', parks: 'Parcs nationaux', programme: 'Programme jour par jour', day: 'Jour',
    price: 'Montant', vehicleRental: 'Location du véhicule', driverAllowance: 'Indemnité du chauffeur-guide', fuel: 'Carburant', other: 'Autres frais', total: 'Montant total',
    estimate: 'Estimation de la plateforme, confirmée dans votre devis.', noAmount: 'Le montant vous est communiqué avec votre devis.',
    emptyReturn: (n: number) => `Le montant comprend ${n} jour${n > 1 ? 's' : ''} de retour à vide vers Antananarivo (véhicule et chauffeur-guide), car le voyage se termine loin d’Antananarivo.`,
    fuelKm: (total: string, c: string, r: string | null, l: string) => `Carburant calculé sur ${total} : ${c} de circuit${r ? ` + ${r} de retour à vide` : ''} + ${l} pour les déplacements pendant les visites.`,
    flexible: 'Ce programme est une proposition : nous l’ajustons ensemble à votre rythme, à la météo et à l’état des routes.',
    contact: 'Vos contacts', vonjy: 'Vonjy, votre chauffeur-guide', platform: 'Plateforme ANABO', follow: 'Suivi de votre demande', issued: 'établi le',
  },
  en: {
    doc: 'Tailor-made itinerary', preparedFor: 'Prepared for', ref: 'Reference', essentials: 'Your trip', dates: 'Dates', toDefine: 'to be confirmed', duration: 'Duration',
    days: (n: number) => `${n} day${n > 1 ? 's' : ''}`, travellers: 'Travellers', adults: (a: number, c: number) => `${a} adult${a > 1 ? 's' : ''}${c ? `, ${c} child${c > 1 ? 'ren' : ''}` : ''}`,
    vehicle: 'Vehicle', route: 'Route', parks: 'National parks', programme: 'Day-by-day itinerary', day: 'Day',
    price: 'Amount', vehicleRental: 'Vehicle rental', driverAllowance: 'Driver-guide allowance', fuel: 'Fuel', other: 'Other fees', total: 'Total amount',
    estimate: 'Platform estimate, confirmed in your quote.', noAmount: 'The amount is sent to you with your quote.',
    emptyReturn: (n: number) => `The amount includes ${n} empty-return day${n > 1 ? 's' : ''} to Antananarivo (vehicle and driver-guide), as the trip ends far from Antananarivo.`,
    fuelKm: (total: string, c: string, r: string | null, l: string) => `Fuel calculated on ${total}: ${c} of touring${r ? ` + ${r} of empty return` : ''} + ${l} for trips during visits.`,
    flexible: 'This itinerary is a proposal: we adjust it together to your pace, the weather and road conditions.',
    contact: 'Your contacts', vonjy: 'Vonjy, your driver-guide', platform: 'ANABO platform', follow: 'Your request', issued: 'issued on',
  },
  it: {
    doc: 'Programma su misura', preparedFor: 'Preparato per', ref: 'Riferimento', essentials: 'Il vostro viaggio', dates: 'Date', toDefine: 'da definire', duration: 'Durata',
    days: (n: number) => `${n} giorn${n > 1 ? 'i' : 'o'}`, travellers: 'Viaggiatori', adults: (a: number, c: number) => `${a} adult${a > 1 ? 'i' : 'o'}${c ? `, ${c} bambin${c > 1 ? 'i' : 'o'}` : ''}`,
    vehicle: 'Veicolo', route: 'Percorso', parks: 'Parchi nazionali', programme: 'Programma giorno per giorno', day: 'Giorno',
    price: 'Importo', vehicleRental: 'Noleggio del veicolo', driverAllowance: 'Indennità dell’autista-guida', fuel: 'Carburante', other: 'Altre spese', total: 'Importo totale',
    estimate: 'Stima della piattaforma, confermata nel vostro preventivo.', noAmount: 'L’importo vi viene comunicato con il preventivo.',
    emptyReturn: (n: number) => `L’importo comprende ${n} giorn${n > 1 ? 'i' : 'o'} di rientro a vuoto verso Antananarivo (veicolo e autista-guida), perché il viaggio termina lontano da Antananarivo.`,
    fuelKm: (total: string, c: string, r: string | null, l: string) => `Carburante calcolato su ${total}: ${c} di circuito${r ? ` + ${r} di rientro a vuoto` : ''} + ${l} per gli spostamenti durante le visite.`,
    flexible: 'Questo programma è una proposta: lo adattiamo insieme ai vostri ritmi, al meteo e allo stato delle strade.',
    contact: 'I vostri contatti', vonjy: 'Vonjy, il vostro autista-guida', platform: 'Piattaforma ANABO', follow: 'La vostra richiesta', issued: 'redatto il',
  },
} as const

const FOOTER = [
  `${LEGAL_IDENTITY.name} · ${LEGAL_IDENTITY.legalName} · NIF ${LEGAL_IDENTITY.nif} · STAT ${LEGAL_IDENTITY.stat}`,
  `${LEGAL_IDENTITY.address} · WhatsApp ${OFFICIAL_CONTACT.whatsapp} · ${OFFICIAL_CONTACT.companyEmail} · roadtrip.anabo.mg`,
]

/** Lieux du parcours, chacun une fois, à partir des jours (« A – B »). */
function routeOf(places: string[]) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const place of places) {
    for (const part of place.split(/\s+[–—-]\s+/)) {
      const p = part.trim()
      if (p && !seen.has(p.toLocaleLowerCase())) { seen.add(p.toLocaleLowerCase()); out.push(p) }
    }
  }
  return out
}

/** Le parc est-il cité dans les jours gardés ? (nom ou nom courant, ex. « Analamazaotra (Andasibe) », « Nosy Ve Androka ») */
function parkMentioned(name: string, haystack: string) {
  const names = new Set<string>()
  for (const part of name.split(/[()]/).map((x) => x.trim()).filter(Boolean)) {
    names.add(part)
    for (const piece of part.split(/[-\s]+/)) if (piece.length >= 5) names.add(piece)
    const words = part.split(/\s+/)
    if (words.length > 2) names.add(words.slice(0, 2).join(' '))
  }
  return [...names].some((n) => haystack.includes(n.toLocaleLowerCase()))
}

export async function buildProgrammePdf(ctx: QuoteDocumentContext, programme: QuoteProgrammeData) {
  const q = ctx.quote
  const lang = langOf(q.locale)
  const t = COPY[lang]
  const intl = INTL[lang]
  const days = programme.days
  const start = q.acceptedStartDate || q.startDate
  const dateOf = (i: number) => (start ? new Date(start.getTime() + i * DAY_MS) : null)
  const fmtDate = (d: Date, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl, { ...opts, timeZone: 'UTC' }).format(d)
  const km = (n: number | undefined) => `${new Intl.NumberFormat(intl, { useGrouping: 'always' }).format(Math.round(n || 0))} km`
  const money = (n: number, currency: string | null) => formatAmount(n, currency, intl)

  const title = programme.title || q.circuitTitle || t.doc
  const w = await PdfWriter.create({ title: `${t.doc} – ${title}`, header: `${t.doc} · ${q.reference}`, footer: FOOTER })
  const issued = new Intl.DateTimeFormat(intl, { dateStyle: 'long', timeZone: 'Indian/Antananarivo' }).format(new Date())
  w.title(title, `${t.preparedFor} ${q.firstName} · ${t.ref} ${q.reference} · ${t.issued} ${issued}`)
  if (programme.intro) w.text(programme.intro, { size: 10 })

  // L'essentiel
  const end = dateOf(days.length - 1)
  const parks = new Map<string, string>()
  const catalog = await getCatalog()
  // Parcs des circuits d'origine, seulement s'ils sont encore cités dans les jours gardés
  const haystack = days.map((d) => `${d.place} ${d.text}`).join(' ').toLocaleLowerCase()
  for (const slug of new Set(days.map((d) => d.circuit).filter((s): s is string => !!s))) {
    for (const p of circuitParks(catalog, slug)) if (parkMentioned(p.name, haystack)) parks.set(p.name, p.name)
  }
  const route = routeOf(days.map((d) => d.place))
  w.section(t.essentials)
  w.rows([
    [t.dates, start && end ? `${fmtDate(start, { day: 'numeric', month: 'long', year: 'numeric' })} -> ${fmtDate(end, { day: 'numeric', month: 'long', year: 'numeric' })}` : t.toDefine],
    [t.duration, t.days(days.length)],
    [t.travellers, t.adults(q.adults, q.children)],
    [t.vehicle, q.vehicleLabel ? `${q.vehicleLabel}${q.vehicleCount > 1 ? ` x ${q.vehicleCount}` : ''}` : t.toDefine],
    [t.route, route.length > 1 ? route.join(' – ') : null],
    [t.parks, parks.size ? [...parks.keys()].join(', ') : null],
  ], 110)

  // Jour par jour
  w.section(t.programme)
  days.forEach((d, i) => {
    w.ensure(36)
    const date = dateOf(i)
    const head = `${t.day} ${i + 1}${date ? ` · ${fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short' })}` : ''}${d.place ? ` – ${d.place}` : ''}`
    w.text(head, { size: 10, font: w.bold })
    // Paragraphes serrés : une ligne par paragraphe, sans ligne vide
    if (d.text) w.text(d.text.replace(/\n\s*\n+/g, '\n'), { size: 9, color: MUTED })
    w.gap(4)
  })
  w.gap(2)
  w.text(t.flexible, { size: 9 })

  // Montant : validé dans la fiche, sinon estimation de la plateforme ; toujours détaillé
  w.section(t.price)
  const calc = await calculateQuoteAmount(q).catch(() => null)
  const validated = typeof q.quoteTotalAmount === 'number'
  const currency = validated ? q.quoteCurrency : calc?.currency ?? null
  const parts = validated
    ? { vehicle: q.vehicleAmount, driver: q.driverAmount, fuel: q.fuelAmount, other: q.otherAmount, total: q.quoteTotalAmount as number }
    : calc ? { vehicle: calc.vehicle, driver: calc.driver, fuel: calc.fuel, other: 0, total: calc.total } : null
  if (parts) {
    const lines: [string, string, ('strong' | 'accent')?][] = []
    if (parts.vehicle) lines.push([t.vehicleRental, money(parts.vehicle, currency)])
    if (parts.driver) lines.push([t.driverAllowance, money(parts.driver, currency)])
    if (parts.fuel) lines.push([t.fuel, money(parts.fuel, currency)])
    if (parts.other) lines.push([t.other, money(parts.other, currency)])
    lines.push([t.total, money(parts.total, currency), 'strong'])
    w.amounts(lines)
    if (calc?.emptyReturnDays) w.text(t.emptyReturn(calc.emptyReturnDays), { size: 9 })
    const fk = calc?.fuelDetail
    if (fk?.circuitKm !== undefined && fk.localKm !== undefined) {
      w.text(t.fuelKm(km(fk.distanceKm), km(fk.circuitKm), fk.returnKm ? km(fk.returnKm) : null, km(fk.localKm)), { size: 9 })
    }
    if (!validated) w.text(t.estimate, { size: 9, color: MUTED })
  } else {
    w.text(t.noAmount, { size: 10 })
  }
  w.text(BREAKDOWN_COPY[lang].notIncluded, { size: 8.5, color: MUTED })

  // Contacts
  w.section(t.contact)
  w.rows([
    [t.vonjy, `${OFFICIAL_CONTACT.driverGuidePhone} · ${OFFICIAL_CONTACT.driverGuideEmail}`],
    [t.platform, `WhatsApp ${OFFICIAL_CONTACT.whatsapp} · ${OFFICIAL_CONTACT.companyEmail}`],
    [t.follow, `${SITE_URL.replace(/^https?:\/\//, '')} · ${t.ref} ${q.reference}`],
  ], 150)
  return w.finish()
}

export function programmeFileName(ctx: QuoteDocumentContext) {
  const label = { fr: 'Programme', en: 'Itinerary', it: 'Programma' }[langOf(ctx.quote.locale)]
  return `ANABO-${label}-${ctx.quote.reference}.pdf`
}
