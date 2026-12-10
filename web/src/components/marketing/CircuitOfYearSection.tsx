import Link from 'next/link'
import { Check, Clock, MapPinned, Route, Star } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { sanityClient, getImageUrl } from '@/lib/sanity'
import { getMarketingSettings, getActivePromotions, bestPromotionFor, promotionBadge } from '@/lib/marketing'
import { getPublicCircuitDurations } from '@/lib/circuit-duration-actions'
import { circuitDurationRange } from '@/lib/duration-range'
import { titleCase } from '@/lib/typography'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { CardSlideshow } from '@/components/ui/CardSlideshow'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import type { SanityImage } from '@/lib/types'

type CircuitData = {
  title: string
  slug: string
  excerpt?: string
  cardSummary?: string
  routeStops?: string[]
  featuredImage?: SanityImage & { alt?: string }
  gallery?: (SanityImage & { alt?: string })[]
}

const query = `
  *[_type == "page" && pageType == "circuit" && slug.current == $slug && language == $locale && !(_id in path("drafts.**"))][0]{
    title, "slug": slug.current, excerpt, cardSummary, routeStops,
    featuredImage{ ..., asset->, alt },
    "gallery": modules[_type == "galleryBlock"][0].images[0...10]{ ..., asset->, alt }
  }
`

const COPY = {
  fr: { eyebrow: (y: number | string) => `Circuit de l’année ${y}`, duration: 'Durée', days: (a: number, b: number) => (a === b ? `${a} jours` : `${a} à ${b} jours`), route: 'Itinéraire', loop: 'Départ et retour', highlights: 'Points forts', cta: 'Demander un devis', see: 'Voir le programme', promo: (badge: string) => `${badge} en ce moment`, previous: 'Photo précédente', next: 'Photo suivante', goTo: 'Photo' },
  en: { eyebrow: (y: number | string) => `Tour of the year ${y}`, duration: 'Duration', days: (a: number, b: number) => (a === b ? `${a} days` : `${a} to ${b} days`), route: 'Itinerary', loop: 'Start and finish', highlights: 'Highlights', cta: 'Request a quote', see: 'See the programme', promo: (badge: string) => `${badge} right now`, previous: 'Previous photo', next: 'Next photo', goTo: 'Photo' },
  it: { eyebrow: (y: number | string) => `Circuito dell’anno ${y}`, duration: 'Durata', days: (a: number, b: number) => (a === b ? `${a} giorni` : `da ${a} a ${b} giorni`), route: 'Itinerario', loop: 'Partenza e ritorno', highlights: 'Punti salienti', cta: 'Richiedi un preventivo', see: 'Vedi il programma', promo: (badge: string) => `${badge} in questo momento`, previous: 'Foto precedente', next: 'Foto successiva', goTo: 'Foto' },
}

/** Mise en avant du circuit de l’année (réglé dans Studio > Paramètres du site > Marketing). */
export async function CircuitOfYearSection({ locale }: { locale: Locale }) {
  const { circuitOfYear } = await getMarketingSettings()
  if (!circuitOfYear || circuitOfYear.enabled === false || !circuitOfYear.circuitSlug) return null
  const slug = circuitOfYear.circuitSlug
  const [circuit, durations, promotions] = await Promise.all([
    sanityClient.fetch<CircuitData | null>(query, { slug, locale }, { next: { revalidate: 300 } }).catch(() => null),
    getPublicCircuitDurations([slug]).catch(() => []),
    getActivePromotions(locale, { circuitSlug: slug }),
  ])
  if (!circuit) return null
  const t = COPY[locale]
  const texts = circuitOfYear[locale] || circuitOfYear.fr || {}
  const range = circuitDurationRange(durations, [slug], null)
  const promo = bestPromotionFor(promotions, slug)
  const slides = [circuit.featuredImage, ...(circuit.gallery || [])]
    .filter((image): image is SanityImage & { alt?: string } => !!image)
    .map((image) => ({ url: getImageUrl(image, 1400, 82) || '', alt: image.alt || circuit.title }))
    .filter((slide, i, all) => slide.url && all.findIndex((other) => other.url === slide.url) === i)
    .slice(0, 10)
  const stops = (circuit.routeStops || []).map((stop) => stop.replace(/,\s*Madagascar$/i, '').replace(/ National Park$/i, '').trim()).filter(Boolean)
  const loop = stops.length > 1 && stops[0] === stops[stops.length - 1]
  const highlights = (texts.highlights || []).filter(Boolean).slice(0, 6)
  const quoteHref = `/${locale}/contact?circuit=${encodeURIComponent(slug)}`

  return (
    <section id="circuit-de-l-annee" className="container-custom py-14 md:py-20" aria-labelledby="circuit-of-year-title">
      <div className="grid overflow-hidden rounded-[2.5rem] bg-ink text-white shadow-[0_40px_80px_-40px_rgba(19,48,42,0.8)] lg:grid-cols-[1.15fr_1fr]">
        <div className="group relative min-h-[22rem] sm:min-h-[28rem]">
          {slides.length > 0 && <CardSlideshow images={slides} sizes="(min-width: 1024px) 55vw, 100vw" interval={5} showArrows showDots labels={{ previous: t.previous, next: t.next, goTo: t.goTo }} />}
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-ink/40" />
          <span className="absolute left-5 top-5 z-[4] inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-lg">
            <Star className="h-4 w-4 fill-white" aria-hidden="true" />
            {t.eyebrow(circuitOfYear.year || new Date().getFullYear())}
          </span>
          {promo && <span className="absolute bottom-5 left-5 z-[4] rounded-full bg-white px-4 py-1.5 text-sm font-bold text-accent shadow">{t.promo(promotionBadge(promo, locale))}</span>}
        </div>
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:p-12">
          <p className="eyebrow !text-accent-light">{t.eyebrow(circuitOfYear.year || new Date().getFullYear())}</p>
          <h2 id="circuit-of-year-title" className="mt-3 text-[clamp(2rem,4vw,3.2rem)] font-light leading-[1.05] [&_.title-accent]:text-accent-light">
            <AccentTitle text={titleCase(circuit.title, locale)} />
          </h2>
          {(texts.tagline || circuit.cardSummary || circuit.excerpt) && (
            <p className="mt-4 text-lg leading-8 text-white/80">{texts.tagline || circuit.cardSummary || circuit.excerpt}</p>
          )}
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {range && (
              <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/55"><Clock className="h-4 w-4 text-accent-light" aria-hidden="true" />{t.duration}</dt>
                <dd className="mt-1 text-xl font-medium">{t.days(range.minDays, range.maxDays)}</dd>
              </div>
            )}
            {stops.length > 1 && (
              <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <dt className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-white/55"><MapPinned className="h-4 w-4 text-accent-light" aria-hidden="true" />{t.route}</dt>
                <dd className="mt-1 text-xl font-medium">{loop ? `${t.loop} : ${stops[0]}` : `${stops[0]} → ${stops[stops.length - 1]}`}</dd>
              </div>
            )}
          </dl>
          {stops.length > 2 && (
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/70">
              <Route className="h-4 w-4 text-accent-light" aria-hidden="true" />
              {stops.map((stop, i) => (
                <span key={`${stop}-${i}`} className="inline-flex items-center gap-2">{i > 0 && <span aria-hidden="true" className="text-white/30">·</span>}{stop}</span>
              ))}
            </p>
          )}
          {highlights.length > 0 && (
            <div className="mt-6">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">{t.highlights}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-white/85">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent"><Check className="h-3 w-3" aria-hidden="true" /></span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {/* « Contactez-moi » et « Écrivez-moi » d'abord ; en mobile, côte à côte au-dessus des autres boutons */}
          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ContactMeButtons locale={locale} tone="light" existingHrefs={[quoteHref]} />
            <Link href={quoteHref} className="btn-accent w-full sm:w-auto">{texts.ctaLabel || t.cta}</Link>
            <Link href={`/${locale}/${slug}`} className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-ink sm:w-auto">{t.see}</Link>
          </div>
        </div>
      </div>
    </section>
  )
}
