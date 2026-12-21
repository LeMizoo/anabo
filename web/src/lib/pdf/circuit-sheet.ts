import { sanityClient } from '@/lib/sanity'
import { LEGAL_IDENTITY, OFFICIAL_CONTACT } from '@/lib/contact'
import { PdfWriter, MUTED } from '@/lib/pdf/pdf-writer'
import { DAY_TITLE } from '@/lib/circuit-layout'
import { getPublicCircuitDurations } from '@/lib/circuit-duration-actions'
import { circuitDurationRange } from '@/lib/duration-range'
import { circuitFromPrice } from '@/lib/promo-pricing'
import { breakdownRows, BREAKDOWN_COPY } from '@/lib/price-breakdown'
import { circuitSeasonInfo } from '@/lib/circuit-seasons'
import { circuitParks } from '@/lib/mnp-parks'
import { isComingSoon } from '@/lib/coming-soon'
import { getCatalog } from '@/lib/content'
import { titleCase } from '@/lib/typography'
import { SITE_URL } from '@/lib/site'
import type { Locale } from '@/lib/i18n'

/**
 * Fiche PDF d'un circuit (1 à 2 pages), fabriquée à la demande à partir des données du site :
 * texte Sanity (programme jour par jour), durée et prix de l'Admin, saison, parcs.
 * Aucune donnée saisie à la main : un nouveau circuit a sa fiche automatiquement.
 */
type Lang = 'fr' | 'en' | 'it'

type SheetData = {
  title: string
  excerpt: string | null
  totalDistanceKm: number | null
  blocks: { title: string | null; text: string | null; hidden: boolean | null }[]
}

const QUERY = `{
  "page": *[_type == "page" && pageType == "circuit" && slug.current == $slug && language == $lang && !(_id in path("drafts.**"))][0]{
    title, excerpt,
    "blocks": modules[_type == "textMediaBlock"]{ title, "text": pt::text(content), "hidden": settings.hidden }
  },
  "km": *[_type == "page" && pageType == "circuit" && slug.current == $slug && language == "fr" && !(_id in path("drafts.**"))][0].totalDistanceKm
}`

const COPY = {
  fr: {
    sheet: 'Fiche circuit', private: 'Circuit privé avec chauffeur-guide', essentials: 'L’essentiel', duration: 'Durée', days: (a: number, b: number) => (a === b ? `${a} jours` : `${a} à ${b} jours selon la saison et l’état des routes`),
    distance: 'Distance', route: 'Parcours', when: 'Quand partir', parks: 'Parcs nationaux', programme: 'Programme jour par jour', price: 'Prix',
    from: (amount: string, days: number, vehicle: string, cap: number) => `À partir de ${amount} pour ${days} jours · ${vehicle}, jusqu’à ${cap} personnes. Prix pour le véhicule avec son chauffeur-guide, pas par personne.`,
    onRequest: 'Le montant est calculé dans la demande de devis, selon vos dates, le véhicule et la saison.',
    book: 'Votre devis', bookText: 'Le devis est gratuit et sans engagement : je l’adapte à vos dates, à votre rythme et à vos envies.',
    quote: 'Demander un devis', vonjy: 'Vonjy, votre chauffeur-guide', platform: 'Plateforme ANABO', soon: 'Circuit en préparation : le programme, les durées et les distances sont indicatifs.',
    more: 'Tout le circuit, photos et avis', issued: 'Fiche générée le',
  },
  en: {
    sheet: 'Tour sheet', private: 'Private tour with driver-guide', essentials: 'At a glance', duration: 'Duration', days: (a: number, b: number) => (a === b ? `${a} days` : `${a} to ${b} days depending on season and road conditions`),
    distance: 'Distance', route: 'Route', when: 'When to go', parks: 'National parks', programme: 'Day-by-day programme', price: 'Price',
    from: (amount: string, days: number, vehicle: string, cap: number) => `From ${amount} for ${days} days · ${vehicle}, up to ${cap} people. Price for the vehicle with its driver-guide, not per person.`,
    onRequest: 'The amount is calculated in the quote request, according to your dates, vehicle and season.',
    book: 'Your quote', bookText: 'The quote is free and with no obligation: I adapt it to your dates, your pace and your wishes.',
    quote: 'Get a quote', vonjy: 'Vonjy, your driver-guide', platform: 'ANABO platform', soon: 'Tour in preparation: programme, durations and distances are indicative.',
    more: 'The full tour, photos and reviews', issued: 'Sheet generated on',
  },
  it: {
    sheet: 'Scheda del circuito', private: 'Circuito privato con autista-guida', essentials: 'L’essenziale', duration: 'Durata', days: (a: number, b: number) => (a === b ? `${a} giorni` : `Da ${a} a ${b} giorni secondo la stagione e lo stato delle strade`),
    distance: 'Distanza', route: 'Percorso', when: 'Quando partire', parks: 'Parchi nazionali', programme: 'Programma giorno per giorno', price: 'Prezzo',
    from: (amount: string, days: number, vehicle: string, cap: number) => `A partire da ${amount} per ${days} giorni · ${vehicle}, fino a ${cap} persone. Prezzo per il veicolo con il suo autista-guida, non a persona.`,
    onRequest: 'L’importo viene calcolato nella richiesta di preventivo, secondo le vostre date, il veicolo e la stagione.',
    book: 'Il vostro preventivo', bookText: 'Il preventivo è gratuito e senza impegno: lo adatto alle vostre date, ai vostri ritmi e ai vostri desideri.',
    quote: 'Richiedete un preventivo', vonjy: 'Vonjy, il vostro autista-guida', platform: 'Piattaforma ANABO', soon: 'Circuito in preparazione: programma, durate e distanze sono indicativi.',
    more: 'Tutto il circuito, foto e recensioni', issued: 'Scheda generata il',
  },
} as const

const INTL: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', it: 'it-IT' }
const FOOTER = [
  `${LEGAL_IDENTITY.name} · ${LEGAL_IDENTITY.legalName} · NIF ${LEGAL_IDENTITY.nif} · STAT ${LEGAL_IDENTITY.stat}`,
  `${LEGAL_IDENTITY.address} · WhatsApp ${OFFICIAL_CONTACT.whatsapp} · ${OFFICIAL_CONTACT.companyEmail} · roadtrip.anabo.mg`,
]

/** Première phrase utile d'un jour (étape, temps de route…), raccourcie pour tenir sur une ou deux lignes. */
function dayLine(text: string | null) {
  const parts = (text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean)
  const line = parts.slice(0, 2).join(' · ')
  return line.length > 170 ? `${line.slice(0, 167).replace(/\s+\S*$/, '')}…` : line
}

/** Liste des lieux à partir des titres des jours (« Jour 2 : A – B »), chaque lieu une fois. */
function routeFromDays(titles: string[]) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const t of titles) {
    for (const part of (t.match(DAY_TITLE)?.[3] || '').split(/\s+[–—-]\s+/)) {
      const p = part.trim()
      if (p && !seen.has(p.toLocaleLowerCase())) { seen.add(p.toLocaleLowerCase()); out.push(p) }
    }
  }
  return out
}

export async function buildCircuitSheetPdf(slug: string, locale: string): Promise<{ buffer: Buffer; fileName: string } | null> {
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const t = COPY[lang]
  const data = await sanityClient.fetch<{ page: SheetData | null; km: number | null }>(QUERY, { slug, lang }, { cache: 'no-store' })
  const page = data?.page
  if (!page?.title) return null

  const title = titleCase(page.title, lang)
  const blocks = (page.blocks || []).filter((b) => !b.hidden)
  const days = blocks.filter((b) => DAY_TITLE.test(b.title || ''))
  const [durations, price, catalog] = await Promise.all([
    getPublicCircuitDurations([slug]).catch(() => []),
    circuitFromPrice(slug).catch(() => null),
    getCatalog(),
  ])
  const range = circuitDurationRange(durations, [slug], null)
  const season = circuitSeasonInfo(catalog, slug, lang as Locale)
  const parks = circuitParks(catalog, slug)
  const route = routeFromDays(days.map((d) => d.title || ''))
  const km = data.km ? `${new Intl.NumberFormat(INTL[lang], { useGrouping: 'always' }).format(data.km)} km` : null
  const pageUrl = `${SITE_URL}/${lang}/${slug}`

  const w = await PdfWriter.create({ title: `${t.sheet} – ${title}`, header: t.sheet, footer: FOOTER })
  w.title(title, `${t.private} · ${pageUrl.replace(/^https?:\/\//, '')}`)
  if (page.excerpt) w.text(page.excerpt, { size: 10, color: MUTED })
  if (isComingSoon(catalog, slug)) { w.gap(4); w.note(t.soon) }

  w.section(t.essentials)
  w.rows([
    [t.duration, range && range.missing.length === 0 ? t.days(range.minDays, range.maxDays) : null],
    [t.distance, km],
    [t.route, route.length > 1 ? route.join(' – ') : null],
    [t.when, season.why ? `${season.label} : ${season.why}` : season.label],
    [t.parks, parks.length ? parks.map((p) => p.name).join(', ') : null],
  ], 120)

  if (days.length) {
    w.section(t.programme)
    for (const d of days) {
      w.ensure(30)
      w.text(d.title || '', { size: 10, font: w.bold })
      const line = dayLine(d.text)
      if (line) w.text(line, { size: 9, color: MUTED })
      w.gap(3)
    }
  }

  w.section(t.price)
  if (price) {
    const money = new Intl.NumberFormat(INTL[lang], { style: 'currency', currency: price.currency, maximumFractionDigits: 0, useGrouping: 'always' }).format(price.total)
    w.text(t.from(money, price.days, price.vehicleName, price.capacity), { size: 10 })
    w.gap(6)
    const { rows, total } = breakdownRows(price.breakdown, lang)
    // Montant à gauche, poste (avec son calcul) à droite : les libellés longs passent à la ligne sans chevaucher.
    w.rows(rows.map((r) => [r.amount, r.help ? `${r.label}. ${r.help}` : r.label] as [string, string]), 90)
    w.amounts([[BREAKDOWN_COPY[lang].total, total, 'strong']])
    w.text(BREAKDOWN_COPY[lang].notIncluded, { size: 8.5, color: MUTED })
  } else {
    w.text(t.onRequest, { size: 10 })
  }

  w.section(t.book)
  w.text(t.bookText, { size: 10 })
  w.gap(4)
  w.rows([
    [t.quote, `${SITE_URL}/${lang}/contact?circuit=${encodeURIComponent(slug)}`.replace(/^https?:\/\//, '')],
    [t.vonjy, `${OFFICIAL_CONTACT.driverGuidePhone} · ${OFFICIAL_CONTACT.driverGuideEmail}`],
    [t.platform, `WhatsApp ${OFFICIAL_CONTACT.whatsapp} · ${OFFICIAL_CONTACT.companyEmail}`],
    [t.more, pageUrl.replace(/^https?:\/\//, '')],
  ], 150)
  w.gap(6)
  w.text(`${t.issued} ${new Intl.DateTimeFormat(INTL[lang], { dateStyle: 'long', timeZone: 'Indian/Antananarivo' }).format(new Date())}`, { size: 8, color: MUTED })

  const buffer = await w.finish()
  const safe = slug.replace(/[^a-z0-9-]/g, '')
  return { buffer, fileName: `ANABO-${safe}-${lang}.pdf` }
}
