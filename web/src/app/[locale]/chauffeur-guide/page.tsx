import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { Award, BadgeCheck, Car, HeartHandshake, KeyRound, Languages, MapPinned, Quote, Route, ShieldCheck, Star, Users } from 'lucide-react'
import { locales, type Locale } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { sanityClient } from '@/lib/sanity'
import { circuitsQuery } from '@/lib/queries'
import type { Circuit } from '@/lib/types'
import { titleCase } from '@/lib/typography'
import { getApprovedCustomerTestimonials } from '@/lib/customer-testimonials'
import { getReviewStats } from '@/lib/review-stats'
import { circuitSeasonInfo, circuitSeasonTexts } from '@/lib/circuit-seasons'
import { CircuitSeasonMarks } from '@/components/ui/SeasonMark'
import { JotformWidget } from '@/components/pages/JotformWidget'
import { SITE_URL } from '@/lib/site'
import { getCatalog } from '@/lib/content'
import { getDriverProfile } from '@/lib/driver-profile'
import { EscapeCard } from '@/components/marketing/EscapeCard'
import { comingSoonLabel, isComingSoon } from '@/lib/coming-soon'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { TripadvisorLink } from '@/components/ui/TripadvisorLink'
import { BOOK_PATH } from '@/lib/book-label'

export const revalidate = 300

type Props = { params: Promise<{ locale: string }> }

/*
 * Profil de Vonjy, chauffeur-guide (à la manière des profils de guides privés).
 * Textes dans Sanity (Profil du chauffeur-guide) ; faits tirés de la page À propos et de l'accueil : ne rien ajouter sans source.
 */
const ICONS = { award: Award, route: Route, languages: Languages, badge: BadgeCheck, map: MapPinned, heart: HeartHandshake, users: Users, car: Car, shield: ShieldCheck, key: KeyRound } as const
const intlLocale = (locale: Locale) => (locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR')

type StudioReview = { _id: string; authorName: string; authorCountry?: string; content: string; rating?: number; date?: string }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!locales.includes(locale as Locale)) return {}
  const t = await getDriverProfile(locale as Locale)
  if (!t?.title) return {}
  const title = t.subtitle ? `${t.title}, ${t.subtitle.charAt(0).toLowerCase()}${t.subtitle.slice(1)}` : t.title
  return { title, description: t.meta, alternates: pageAlternates(locale, '/chauffeur-guide'), openGraph: { title, description: t.meta, images: ['/sary/vonjy-accueil.jpeg'] } }
}

export default async function DriverGuidePage({ params }: Props) {
  const { locale: raw } = await params
  if (!locales.includes(raw as Locale)) notFound()
  const locale = raw as Locale
  setRequestLocale(locale)
  const t = await getDriverProfile(locale)
  if (!t?.title) notFound()

  const [circuitsRaw, stats, clientReviews, studioReviews, catalog] = await Promise.all([
    sanityClient.fetch<Circuit[]>(circuitsQuery, { locale }, { next: { revalidate: 300 } }).catch(() => [] as Circuit[]),
    getReviewStats(),
    getApprovedCustomerTestimonials({ limit: 6 }),
    sanityClient
      .fetch<StudioReview[]>(`*[_type == "testimonial" && !(_id in path("drafts.**")) && published != false] | order(date desc)[0...6]{ _id, authorName, authorCountry, content, rating, date }`, {}, { next: { revalidate: 300 } })
      .catch(() => [] as StudioReview[]),
    getCatalog(),
  ])
  const circuits = circuitsRaw.filter((c) => c.slug)
  const reviews = [...studioReviews, ...clientReviews].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6)
  const seasonNote = circuitSeasonTexts(catalog, locale).note

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Vonjy',
    jobTitle: t.subtitle,
    image: `${SITE_URL}/sary/vonjy-accueil.jpeg`,
    url: `${SITE_URL}/${locale}/chauffeur-guide`,
    worksFor: { '@type': 'TravelAgency', name: 'ANABO Roadtrip Madagascar', url: SITE_URL },
    knowsLanguage: ['mg', 'fr', 'en', 'it'],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />

      {/* Carte de profil : sobre, photo, faits vérifiés */}
      <section className="bg-cream py-12 md:py-20">
        <div className="container-custom">
          <div className="grid overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-[0_30px_60px_-45px_rgba(19,48,42,0.6)] md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <div className="relative aspect-[4/5] bg-cream sm:aspect-[4/3] md:aspect-auto md:min-h-[32rem]">
              <Image src="/sary/vonjy-accueil.jpeg" alt="Vonjy" fill priority sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" style={{ objectPosition: '50% 68%' }} />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-10 md:p-12">
              <p className="eyebrow">{t.eyebrow}</p>
              <h1 className="mt-3 font-caflisch text-5xl font-normal leading-none text-[#13302A] md:text-6xl">{t.title}</h1>
              <p className="mt-3 text-lg font-medium text-ink/80">{t.subtitle}</p>
              {stats && (
                <a href="#avis-voyageurs" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="flex" aria-hidden="true">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.round(stats.average) ? 'fill-[#E9B949] text-[#E9B949]' : 'text-ink/20'}`} />
                    ))}
                  </span>
                  {(t.reviewsSummary || '{avg}/5 · {count}').replace('{avg}', stats.average.toLocaleString(intlLocale(locale))).replace('{count}', String(stats.count))}
                </a>
              )}
              <p className="mt-5 max-w-xl leading-7 text-ink/75">{t.intro}</p>
              <dl className="mt-7 grid gap-3 sm:grid-cols-2">
                {(t.facts || []).map((fact) => {
                  const Icon = ICONS[fact.icon as keyof typeof ICONS] || BadgeCheck
                  const text = fact.text || ''
                  const link = fact.linkText && fact.linkUrl && text.includes(fact.linkText) ? { text: fact.linkText, href: fact.linkUrl } : null
                  return (
                    <div key={fact._key} className="flex gap-3 rounded-2xl border border-ink/10 bg-cream/50 p-4">
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-ink/55">{fact.label}</dt>
                        <dd className="mt-1 text-sm leading-5 text-ink">
                          {link ? (
                            <>
                              {text.slice(0, text.indexOf(link.text))}
                              <a href={link.href} target="_blank" rel="noopener" className="underline decoration-ink/30 underline-offset-2 hover:text-accent hover:decoration-accent">
                                {link.text}
                              </a>
                              {text.slice(text.indexOf(link.text) + link.text.length)}
                            </>
                          ) : (
                            text
                          )}
                        </dd>
                      </div>
                    </div>
                  )
                })}
              </dl>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <QuoteRow locale={locale} size="md">
                  <Link href={`/${locale}${BOOK_PATH}`} className="btn-ink min-w-0 flex-1 sm:flex-initial">{t.cta}</Link>
                </QuoteRow>
              </div>
              <Link href={`/${locale}/about-us`} className="mt-4 text-sm font-semibold text-accent underline underline-offset-4">{t.about} →</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Pourquoi une équipe locale */}
      <section className="container-custom py-14 md:py-20" aria-labelledby="why-local">
        <h2 id="why-local" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.whyTitle}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(t.why || []).map((item) => {
            const Icon = ICONS[item.icon as keyof typeof ICONS] || BadgeCheck
            return (
              <div key={item._key} className="rounded-[1.5rem] border border-ink/10 bg-white p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent/10 text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink/70">{item.text}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Mes circuits */}
      {circuits.length > 0 && (
        <section className="bg-cream py-14 md:py-20" aria-labelledby="my-circuits">
          <div className="container-custom">
            <h2 id="my-circuits" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.circuitsTitle}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-ink/70">{t.circuitsIntro} {seasonNote}</p>
            <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {circuits.map((circuit) => {
                const season = circuitSeasonInfo(catalog, circuit.slug, locale)
                return (
                  <li key={circuit.slug}>
                    <Link href={`/${locale}/${circuit.slug}`} className="flex h-full items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white px-5 py-4 transition hover:-translate-y-0.5 hover:border-accent/40">
                      <span>
                        <span className="block font-medium text-ink">
                          {titleCase(circuit.title, locale)}
                          {isComingSoon(catalog, circuit.slug) && <span className="ml-2 rounded-full bg-cream px-2 py-0.5 align-middle text-[0.65rem] font-semibold uppercase tracking-wider text-ink/70">{comingSoonLabel(catalog, locale)}</span>}
                        </span>
                        <span className="mt-1 flex items-center gap-2 text-xs text-ink/60">
                          <CircuitSeasonMarks season={season.marks} />
                          {season.label}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-accent">→</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
            <div className="mt-8 text-center">
              <Link href={`/${locale}/sur-mesure`} className="btn-accent inline-flex">{t.custom}</Link>
            </div>
          </div>
        </section>
      )}


      {/* Escapades de quelques jours (aussi dans Idées de circuits), demandées dans le devis */}
      <section id="escapades" className="scroll-mt-24 py-14 md:py-20" aria-labelledby="escapes-title">
        <div className="container-custom">
          <h2 id="escapes-title" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.escapesTitle}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-ink/70">{t.escapesIntro}</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {catalog.escapes.map((escape) => (
              <EscapeCard key={escape.id} escape={escape} locale={locale} />
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-ink/55">{catalog.texts.escapesNote[locale]}</p>
        </div>
      </section>

      {/* Avis : témoignages publiés et avis Tripadvisor */}
      <section id="avis-voyageurs" className="scroll-mt-24 py-14 md:py-20" aria-labelledby="reviews-title">
        <div className="container-custom">
          <h2 id="reviews-title" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.reviewsTitle}</h2>
          <p className="mt-3 text-center font-accent text-lg italic text-ink/70">{t.reviewsTagline}</p>
          <p className="mt-2 text-center"><TripadvisorLink locale={locale} className="text-accent" /></p>
          {reviews.length > 0 && (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((review) => (
                <figure key={review._id} className="flex flex-col rounded-[2rem] border border-ink/10 bg-white p-7">
                  <Quote className="h-6 w-6 text-accent" aria-hidden="true" />
                  {typeof review.rating === 'number' && (
                    <p className="mt-3 flex gap-0.5" aria-label={`${review.rating}/5`}>
                      {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < (review.rating || 0) ? 'fill-[#E9B949] text-[#E9B949]' : 'text-ink/20'}`} aria-hidden="true" />)}
                    </p>
                  )}
                  <div className="mt-3 flex-1">
                    <blockquote className="font-accent text-lg italic leading-relaxed text-ink/80">« {review.content} »</blockquote>
                  </div>
                  <figcaption className="mt-5 text-sm font-semibold text-ink">{review.authorName}{review.authorCountry ? <span className="font-normal text-ink/70"> · {review.authorCountry}</span> : null}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
        <div className="mt-6">
          <JotformWidget />
        </div>
      </section>
    </>
  )
}
