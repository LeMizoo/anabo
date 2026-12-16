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
import { SHORT_ESCAPES, SHORT_ESCAPES_NOTE } from '@/lib/short-escapes'
import { testimonialTranslation, type TestimonialTranslations } from '@/lib/testimonial-translation'
import { QuoteRow } from '@/components/ui/QuoteRow'

export const revalidate = 300

type Props = { params: Promise<{ locale: string }> }

/*
 * Profil de Vonjy, chauffeur-guide (à la manière des profils de guides privés).
 * Tous les faits viennent de la page À propos (Sanity) et de l'accueil : ne rien ajouter sans source.
 */
/** Institut où Vonjy a été formé et certifié (précision de Vonjy du 16/12/2026). */
const INTH_NAME = 'Institut National de Tourisme et d’Hôtellerie'
const INTH_URL = 'https://inthmadagascar.com/'

const COPY = {
  fr: {
    meta: 'Vonjy, chauffeur-guide malgache certifié depuis 2007 : circuits privés et sur mesure à Madagascar, avis de voyageurs, véhicules entretenus, entreprise locale.',
    eyebrow: 'Votre chauffeur-guide à Madagascar',
    title: 'Vonjy',
    subtitle: 'Chauffeur-guide malgache certifié depuis 2007',
    intro: 'Malgache, fier de mon pays et passionné de voyage, je suis guide et chauffeur-guide à Madagascar depuis 2007. Je propose des circuits privés et sur mesure, adaptés aux envies de chaque voyageur, qu’il s’agisse de photographie, de nature ou de culture. Toutes les images du site sont mes œuvres.',
    facts: [
      { icon: 'award', label: 'Depuis 2007', text: 'Formé et certifié par l’INTH (Institut National de Tourisme et d’Hôtellerie)', link: { text: INTH_NAME, href: INTH_URL } },
      { icon: 'route', label: 'Expérience', text: 'Une solide expérience acquise auprès de différents tours opérateurs' },
      { icon: 'languages', label: 'Langues', text: 'Mon équipe parle malgache, français, anglais et italien' },
      { icon: 'badge', label: 'Entreprise locale', text: 'Une entreprise malgache : vous voyagez directement avec moi et mon équipe' },
      { icon: 'shield', label: 'Agréé par l’État', text: 'Guide touristique national, agréé par l’État' },
      { icon: 'key', label: 'Assuré', text: 'Je loue mon propre 4x4 Land Cruiser vintage, assuré à tous les niveaux' },
    ],
    reviewsSummary: (avg: string, count: number) => `${avg}/5 sur ${count} avis de voyageurs`,
    whyTitle: 'Voyager avec une équipe locale',
    why: [
      { icon: 'map', title: 'Un itinéraire adapté', text: 'Je mise sur la souplesse, pour que vous puissiez découvrir l’île à votre rythme et profiter pleinement de chaque instant.' },
      { icon: 'heart', title: 'Rencontres avec les habitants', text: 'Nos relations au sein des communautés facilitent vos échanges avec les habitants, dans le respect de l’harmonie locale.' },
      { icon: 'users', title: 'Directement avec les gens d’ici', text: 'Nous travaillons directement avec des chauffeurs-guides qualifiés, des guides locaux, des hébergements familiaux autant que possible et de petites entreprises.' },
      { icon: 'car', title: 'Véhicules bien entretenus', text: 'Nos voitures appartiennent à leurs propriétaires, qui les entretiennent régulièrement pour éviter toute panne pendant votre voyage.' },
    ],
    circuitsTitle: 'Mes circuits',
    circuitsIntro: 'Chaque circuit s’adapte à vos dates et à vos envies ; on peut aussi les combiner.',
    custom: 'Créer mon voyage sur mesure',
    escapesTitle: 'Il vous reste quelques jours ?',
    escapesIntro: 'Avant ou après un circuit, je vous propose aussi ces escapades au départ d’Antananarivo. Elles ne sont pas dans mes idées de circuits : demandez-les simplement dans votre devis, seules ou ajoutées à votre voyage.',
    escapesDays: 'Le programme jour par jour',
    escapesCta: 'Demander cette escapade',
    reviewsTitle: 'Ce que disent mes voyageurs',
    reviewsTagline: 'Invités au départ, amis à la fin !',
    cta: 'Demander un devis',
    about: 'Mon parcours en détail',
  },
  en: {
    meta: 'Vonjy, certified Malagasy driver-guide since 2007: private, tailor-made tours in Madagascar, traveller reviews, well-maintained vehicles, local business.',
    eyebrow: 'Your driver-guide in Madagascar',
    title: 'Vonjy',
    subtitle: 'Certified Malagasy driver-guide since 2007',
    intro: 'Malagasy, proud of my country and passionate about travel, I have been a guide and driver-guide in Madagascar since 2007. I offer private, tailor-made tours suited to each traveller’s interests, whether photography, nature or culture. All the images on this site are my own work.',
    facts: [
      { icon: 'award', label: 'Since 2007', text: 'Trained and certified by the INTH (Institut National de Tourisme et d’Hôtellerie)', link: { text: INTH_NAME, href: INTH_URL } },
      { icon: 'route', label: 'Experience', text: 'Solid experience gained with different tour operators' },
      { icon: 'languages', label: 'Languages', text: 'My team speaks Malagasy, French, English and Italian' },
      { icon: 'badge', label: 'Local business', text: 'A Malagasy company: you travel directly with my team and me' },
      { icon: 'shield', label: 'State-approved', text: 'National tourist guide, approved by the State' },
      { icon: 'key', label: 'Insured', text: 'I rent out my own vintage 4x4 Land Cruiser, insured at every level' },
    ],
    reviewsSummary: (avg: string, count: number) => `${avg}/5 from ${count} traveller reviews`,
    whyTitle: 'Travel with a local team',
    why: [
      { icon: 'map', title: 'An itinerary made for you', text: 'I value flexibility, so that you can explore the island at your own pace and enjoy every moment.' },
      { icon: 'heart', title: 'Meeting local people', text: 'Our relationships within communities make it easier for you to connect with local people, respecting local harmony.' },
      { icon: 'users', title: 'Directly with people from here', text: 'We work directly with qualified driver-guides, local guides, family-run accommodation wherever possible and small businesses.' },
      { icon: 'car', title: 'Well-maintained vehicles', text: 'Our cars belong to their owners, who service them regularly to prevent any breakdown during your trip.' },
    ],
    circuitsTitle: 'My tours',
    circuitsIntro: 'Every tour adapts to your dates and wishes; they can also be combined.',
    custom: 'Create my tailor-made trip',
    escapesTitle: 'A few days to spare?',
    escapesIntro: 'Before or after a tour, I also offer these short trips from Antananarivo. They are not among my tour ideas: simply ask for them in your quote, on their own or added to your trip.',
    escapesDays: 'Day-by-day programme',
    escapesCta: 'Ask for this trip',
    reviewsTitle: 'What my travellers say',
    reviewsTagline: 'Guests at the start, friends at the end!',
    cta: 'Request a quote',
    about: 'My story in detail',
  },
  it: {
    meta: 'Vonjy, autista-guida malgascio certificato dal 2007: circuiti privati e su misura in Madagascar, recensioni di viaggiatori, veicoli curati, impresa locale.',
    eyebrow: 'Il tuo autista-guida in Madagascar',
    title: 'Vonjy',
    subtitle: 'Autista-guida malgascio certificato dal 2007',
    intro: 'Malgascio, orgoglioso del mio paese e appassionato di viaggi, sono guida e autista-guida in Madagascar dal 2007. Propongo tour privati e su misura, adattati ai desideri di ogni viaggiatore, che si tratti di fotografia, natura o cultura. Tutte le immagini del sito sono opera mia.',
    facts: [
      { icon: 'award', label: 'Dal 2007', text: 'Formato e certificato dall’INTH (Institut National de Tourisme et d’Hôtellerie)', link: { text: INTH_NAME, href: INTH_URL } },
      { icon: 'route', label: 'Esperienza', text: 'Una solida esperienza maturata con vari tour operator' },
      { icon: 'languages', label: 'Lingue', text: 'Il mio team parla malgascio, francese, inglese e italiano' },
      { icon: 'badge', label: 'Impresa locale', text: 'Un’impresa malgascia: viaggi direttamente con me e il mio team' },
      { icon: 'shield', label: 'Riconosciuto dallo Stato', text: 'Guida turistica nazionale, riconosciuta dallo Stato' },
      { icon: 'key', label: 'Assicurato', text: 'Noleggio il mio 4x4 Land Cruiser d’epoca, assicurato a tutti i livelli' },
    ],
    reviewsSummary: (avg: string, count: number) => `${avg}/5 su ${count} recensioni di viaggiatori`,
    whyTitle: 'Viaggiare con un team locale',
    why: [
      { icon: 'map', title: 'Un itinerario su misura', text: 'Punto sulla flessibilità, perché tu possa scoprire l’isola con i tuoi tempi e goderti ogni momento.' },
      { icon: 'heart', title: 'Incontri con gli abitanti', text: 'Il nostro rapporto con le comunità facilita i tuoi scambi con gli abitanti, nel rispetto dell’armonia locale.' },
      { icon: 'users', title: 'Direttamente con la gente del posto', text: 'Lavoriamo direttamente con autisti-guida qualificati, guide locali, alloggi familiari quando possibile e piccole imprese.' },
      { icon: 'car', title: 'Veicoli ben curati', text: 'Le nostre auto appartengono ai loro proprietari, che le tagliandano regolarmente per evitare guasti durante il viaggio.' },
    ],
    circuitsTitle: 'I miei circuiti',
    circuitsIntro: 'Ogni circuito si adatta alle tue date e ai tuoi desideri; si possono anche combinare.',
    custom: 'Crea il mio viaggio su misura',
    escapesTitle: 'Ti restano ancora alcuni giorni?',
    escapesIntro: 'Prima o dopo un circuito ti propongo anche queste fughe in partenza da Antananarivo. Non sono tra le mie idee di circuiti: chiedile semplicemente nel tuo preventivo, da sole o aggiunte al tuo viaggio.',
    escapesDays: 'Il programma giorno per giorno',
    escapesCta: 'Chiedi questa fuga',
    reviewsTitle: 'Cosa dicono i miei viaggiatori',
    reviewsTagline: 'Ospiti alla partenza, amici all’arrivo!',
    cta: 'Richiedi un preventivo',
    about: 'Il mio percorso in dettaglio',
  },
}

const ICONS = { award: Award, route: Route, languages: Languages, badge: BadgeCheck, map: MapPinned, heart: HeartHandshake, users: Users, car: Car, shield: ShieldCheck, key: KeyRound } as const
const intlLocale = (locale: Locale) => (locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR')

type StudioReview = { _id: string; authorName: string; authorCountry?: string; content: string; translations?: TestimonialTranslations; rating?: number; date?: string }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!locales.includes(locale as Locale)) return {}
  const t = COPY[locale as Locale]
  const title = `${t.title}, ${t.subtitle.charAt(0).toLowerCase()}${t.subtitle.slice(1)}`
  return { title, description: t.meta, alternates: pageAlternates(locale, '/chauffeur-guide'), openGraph: { title, description: t.meta, images: ['/sary/vonjy-accueil.jpeg'] } }
}

export default async function DriverGuidePage({ params }: Props) {
  const { locale: raw } = await params
  if (!locales.includes(raw as Locale)) notFound()
  const locale = raw as Locale
  setRequestLocale(locale)
  const t = COPY[locale]

  const [circuitsRaw, stats, clientReviews, studioReviews] = await Promise.all([
    sanityClient.fetch<Circuit[]>(circuitsQuery, { locale }, { next: { revalidate: 300 } }).catch(() => [] as Circuit[]),
    getReviewStats(),
    getApprovedCustomerTestimonials({ limit: 6 }),
    sanityClient
      .fetch<StudioReview[]>(`*[_type == "testimonial" && !(_id in path("drafts.**")) && published != false] | order(date desc)[0...6]{ _id, authorName, authorCountry, content, translations, rating, date }`, {}, { next: { revalidate: 300 } })
      .catch(() => [] as StudioReview[]),
  ])
  const circuits = circuitsRaw.filter((c) => c.slug)
  const reviews = [...studioReviews, ...clientReviews].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6)
  const seasonNote = circuitSeasonTexts(locale).note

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
                  {t.reviewsSummary(stats.average.toLocaleString(intlLocale(locale)), stats.count)}
                </a>
              )}
              <p className="mt-5 max-w-xl leading-7 text-ink/75">{t.intro}</p>
              <dl className="mt-7 grid gap-3 sm:grid-cols-2">
                {t.facts.map((fact) => {
                  const Icon = ICONS[fact.icon as keyof typeof ICONS]
                  return (
                    <div key={fact.label} className="flex gap-3 rounded-2xl border border-ink/10 bg-cream/50 p-4">
                      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                      <div>
                        <dt className="text-xs font-semibold uppercase tracking-wider text-ink/55">{fact.label}</dt>
                        <dd className="mt-1 text-sm leading-5 text-ink">
                          {fact.link && fact.text.includes(fact.link.text) ? (
                            <>
                              {fact.text.slice(0, fact.text.indexOf(fact.link.text))}
                              <a href={fact.link.href} target="_blank" rel="noopener" className="underline decoration-ink/30 underline-offset-2 hover:text-accent hover:decoration-accent">
                                {fact.link.text}
                              </a>
                              {fact.text.slice(fact.text.indexOf(fact.link.text) + fact.link.text.length)}
                            </>
                          ) : (
                            fact.text
                          )}
                        </dd>
                      </div>
                    </div>
                  )
                })}
              </dl>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <QuoteRow locale={locale} size="md">
                  <Link href={`/${locale}/contact`} className="btn-ink min-w-0 flex-1 sm:flex-initial">{t.cta}</Link>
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
          {t.why.map((item) => {
            const Icon = ICONS[item.icon as keyof typeof ICONS]
            return (
              <div key={item.title} className="rounded-[1.5rem] border border-ink/10 bg-white p-6">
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
                const season = circuitSeasonInfo(circuit.slug, locale)
                return (
                  <li key={circuit.slug}>
                    <Link href={`/${locale}/${circuit.slug}`} className="flex h-full items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-white px-5 py-4 transition hover:-translate-y-0.5 hover:border-accent/40">
                      <span>
                        <span className="block font-medium text-ink">{titleCase(circuit.title, locale)}</span>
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


      {/* Escapades de quelques jours : idées hors « Idées de circuits », demandées dans le devis */}
      <section id="escapades" className="scroll-mt-24 py-14 md:py-20" aria-labelledby="escapes-title">
        <div className="container-custom">
          <h2 id="escapes-title" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.escapesTitle}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-ink/70">{t.escapesIntro}</p>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {SHORT_ESCAPES.map((escape) => (
              <article key={escape.id} className="flex flex-col rounded-[2rem] border border-ink/10 bg-white p-6 md:p-7">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">{escape.when[locale]}</p>
                <h3 className="mt-2 font-caflisch text-2xl font-normal leading-tight text-[#13302A]">{escape.title[locale]}</h3>
                <p className="mt-1 text-sm font-medium text-ink/70">{escape.length[locale]}</p>
                <p className="mt-3 text-sm leading-6 text-ink/80">{escape.summary[locale]}</p>
                {escape.days.length > 0 && (
                  <details className="group mt-4 rounded-2xl border border-ink/10 bg-cream/50 px-4 py-3">
                    <summary className="cursor-pointer list-none text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      <span className="mr-1 inline-block transition-transform group-open:rotate-90" aria-hidden="true">›</span>
                      {t.escapesDays}
                    </summary>
                    <ol className="mt-3 space-y-2.5">
                      {escape.days.map((day) => (
                        <li key={day.fr} className="text-[0.85rem] leading-6 text-ink/80">{day[locale]}</li>
                      ))}
                    </ol>
                  </details>
                )}
                <div className="mt-auto pt-6">
                  <Link href={`/${locale}/contact?escapade=${encodeURIComponent(escape.title[locale])}`} className="btn-ink inline-flex w-full justify-center sm:w-fit">
                    {t.escapesCta}
                  </Link>
                </div>
              </article>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-ink/55">{SHORT_ESCAPES_NOTE[locale]}</p>
        </div>
      </section>

      {/* Avis : témoignages publiés et avis Tripadvisor */}
      <section id="avis-voyageurs" className="scroll-mt-24 py-14 md:py-20" aria-labelledby="reviews-title">
        <div className="container-custom">
          <h2 id="reviews-title" className="text-center text-[clamp(1.8rem,3.6vw,2.6rem)] font-light text-ink">{t.reviewsTitle}</h2>
          <p className="mt-3 text-center font-accent text-lg italic text-ink/70">{t.reviewsTagline}</p>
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
                    {(() => { const tr = testimonialTranslation('translations' in review ? review.translations : null, locale, review.content); return tr ? <p lang={locale} className="mt-2 text-sm leading-relaxed text-ink/65">{tr}</p> : null })()}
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
