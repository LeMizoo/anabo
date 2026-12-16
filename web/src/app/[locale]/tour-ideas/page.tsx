import Link from 'next/link'
import { ConsentMap } from '@/components/pages/ConsentMap'
import type { Metadata } from 'next'
import { ChevronDown, ExternalLink, HelpCircle, MapPinned } from 'lucide-react'
import { setRequestLocale, getTranslations } from 'next-intl/server'
import { sanityClient, getImageUrl } from '@/lib/sanity'
import { pageBySlugQuery, tourIdeasQuery, circuitsQuery } from '@/lib/queries'
import { getRouteMapUrls, getTourRouteStops } from '@/lib/tour-routes'
import { locales, type Locale } from '@/lib/i18n'
import { notFound } from 'next/navigation'
import type { Page, SanityImage, Circuit } from '@/lib/types'
import { PageRenderer } from '@/components/pages/PageRenderer'
import { ImagePlaceholder } from '@/components/pages/ImagePlaceholder'
import { titleCase, titleSizeClass } from '@/lib/typography'
import { pageAlternates } from '@/lib/seo'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { ANABO_TOUR_IDEAS_I18N, CURATED_TO_SANITY_SLUG } from '@/lib/anabo-curated-content'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { TripCard } from '@/components/ui/TripCard'
import { circuitSeasonBadge, circuitSeasonTexts } from '@/lib/circuit-seasons'
import { CircuitSeasonMarks } from '@/components/ui/SeasonMark'
import { getPublicCircuitDurations } from '@/lib/circuit-duration-actions'
import { circuitDurationRange } from '@/lib/duration-range'
import { bestPromotionFor, getActivePromotions, getMarketingSettings, promotionBadge } from '@/lib/marketing'

/*
 * Deux groupes de circuits (demande de Vonjy du 16/12/2026) :
 * « Classic tours » dans cet ordre, puis « Beyond the classic » : Birding, puis un circuit photo s'il existe
 * (adresse contenant « photo »), puis tous les autres, nouveaux circuits compris, dans l'ordre de Sanity ;
 * le voyage sur mesure et les idées sans page ferment la liste.
 */
const CLASSIC_SLUGS = ['sud-et-rn7', 'cote-est-et-lemuriens', 'baobab-et-tsingy', 'circuit-nord-et-nosibe']
const beyondRank = (tour: { slug: string; pageType: string; isCurated?: boolean }) =>
  tour.slug === 'birding-tour' ? 0 : /photo/i.test(tour.slug) ? 1 : tour.pageType === 'custom-trip' || tour.isCurated ? 3 : 2
const GROUP_TITLES = {
  fr: { classic: 'Les circuits classiques', beyond: 'Au-delà des classiques' },
  en: { classic: 'Classic tours', beyond: 'Beyond the classic' },
  it: { classic: 'I circuiti classici', beyond: 'Oltre i classici' },
}

type Props = {
  params: Promise<{ locale: string }>
}

export const dynamic = 'force-dynamic'

type TourIdea = {
  _id: string
  title: string
  slug: string
  pageType: string
  excerpt?: string
  cardTagline?: string
  cardSummary?: string
  featuredImage?: SanityImage
  routeStops?: string[]
  isCurated?: boolean
  gallery?: (SanityImage & { alt?: string })[]
}

function getKeywords(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((keyword): keyword is string => typeof keyword === 'string')
    : []
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale: localeParam } = await params
  if (!locales.includes(localeParam as Locale)) return {}

  const t = await getTranslations({
    locale: localeParam,
    namespace: 'tourIdeas',
  })
  const page = await sanityClient.fetch<Page | null>(
    pageBySlugQuery,
    { slug: 'tour-ideas', locale: localeParam },
    { cache: 'no-store' },
  )
  const title = page?.seo?.metaTitle || page?.title || t('metaTitle')
  const description = page?.seo?.metaDescription || page?.excerpt || t('metaDescription')

  return {
    title,
    description,
    keywords: page?.seo?.keywords || getKeywords(t.raw('keywords')),
    alternates: pageAlternates(localeParam, '/tour-ideas'),
    openGraph: { title, description, url: `/${localeParam}/tour-ideas` },
  }
}

export default async function TourIdeasPage({ params }: Props) {
  const { locale: localeParam } = await params
  if (!locales.includes(localeParam as Locale)) notFound()

  const locale = localeParam as Locale
  setRequestLocale(locale)

  const t = await getTranslations('tourIdeas')

  const [page, sanityTours, circuits] = await Promise.all([
    sanityClient.fetch<Page | null>(
      pageBySlugQuery,
      { slug: 'tour-ideas', locale },
      { cache: 'no-store' },
    ),
    sanityClient.fetch<TourIdea[]>(
      tourIdeasQuery,
      { locale },
      { cache: 'no-store' },
    ),
    sanityClient.fetch<Circuit[]>(
      circuitsQuery,
      { locale },
      { cache: 'no-store' },
    ),
  ])
  const existingTourSlugs = new Set(sanityTours.map((tour) => tour.slug))
  // Idées historiques du code déjà publiées comme pages Sanity (sous une autre adresse) : pas de doublon.
  const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  const existingTitles = new Set(sanityTours.map((tour) => normalize(tour.title || '')))
  const curatedTours: TourIdea[] = ANABO_TOUR_IDEAS_I18N
    .filter((tour) => !existingTourSlugs.has(tour.slug) && !existingTourSlugs.has(CURATED_TO_SANITY_SLUG[tour.slug] || '') && !existingTitles.has(normalize(tour.title[locale])))
    .map((tour) => ({
      _id: `curated-${tour.slug}`,
      title: tour.title[locale],
      slug: tour.slug,
      pageType: 'curated-idea',
      excerpt: tour.summary[locale],
      cardSummary: tour.summary[locale],
      isCurated: true,
    }))
  const tours = [...sanityTours, ...curatedTours]
  const classicTours = CLASSIC_SLUGS.map((slug) => tours.find((tour) => tour.slug === slug)).filter((tour): tour is TourIdea => !!tour)
  const beyondTours = tours
    .filter((tour) => !CLASSIC_SLUGS.includes(tour.slug))
    .map((tour, i) => ({ tour, i }))
    .sort((a, b) => beyondRank(a.tour) - beyondRank(b.tour) || a.i - b.i)
    .map(({ tour }) => tour)
  const groups = [
    { id: 'classic-tours', title: GROUP_TITLES[locale].classic, items: classicTours },
    { id: 'beyond-the-classic', title: GROUP_TITLES[locale].beyond, items: beyondTours },
  ].filter((group) => group.items.length > 0)
  const tc = await getTranslations('circuitPage')
  const [promotions, marketing] = await Promise.all([getActivePromotions(locale), getMarketingSettings()])
  const slideshow = marketing.cardSlideshow || {}
  const slideshowOn = slideshow.enabled !== false
  const ofYear = marketing.circuitOfYear?.enabled !== false && marketing.circuitOfYear?.circuitSlug ? marketing.circuitOfYear : null
  const yearLabel = ofYear ? { fr: `Circuit de l’année ${ofYear.year || ''}`, en: `Tour of the year ${ofYear.year || ''}`, it: `Circuito dell’anno ${ofYear.year || ''}` }[locale].trim() : null
  const slideLabels = { fr: { previous: 'Photo précédente', next: 'Photo suivante', goTo: 'Photo' }, en: { previous: 'Previous photo', next: 'Next photo', goTo: 'Photo' }, it: { previous: 'Foto precedente', next: 'Foto successiva', goTo: 'Foto' } }[locale]
  // Durées indicatives (Admin) pour les pastilles des cartes ; sans base disponible, pas de pastille.
  const durationRows = await getPublicCircuitDurations(sanityTours.filter((tour) => tour.pageType === 'circuit').map((tour) => tour.slug)).catch(() => [])

  const heroModule = page?.modules?.find(
    (module) => module._type === 'heroBlock' && !module.settings?.hidden,
  )
  const remainingModules = heroModule
    ? page?.modules?.filter(
        (module) =>
          module !== heroModule &&
          !(
            module._type === 'headingBlock' &&
            module.title?.trim().toLowerCase() === page.title.trim().toLowerCase()
          ),
      )
    : page?.modules

  return (
    <div className="min-h-screen bg-cream-light pb-24">
      {heroModule && <PageRenderer modules={[heroModule]} locale={locale} />}

      {page?.excerpt && !page.modules?.length && (
        <p className="container-custom mx-auto mt-8 max-w-4xl text-center text-sm leading-7 text-slate-600 md:text-base">
          {page.excerpt}
        </p>
      )}

      {remainingModules?.length ? (
        <PageRenderer
          modules={remainingModules}
          circuits={circuits}
          locale={locale}
          sectionLinks
        />
      ) : null}

      {/* Tous les circuits se font toute l'année ; le climat de chaque saison est décrit sur la page du circuit */}
      <p className="container-custom mx-auto mt-10 flex max-w-3xl items-start justify-center gap-2 text-center text-sm leading-6 text-ink/70 lg:mt-14">
        <CircuitSeasonMarks season="YEAR" className="mt-1.5 shrink-0" />
        <span>{circuitSeasonTexts(locale).note}</span>
      </p>
      {groups.map((group, groupIndex) => (
        <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className={`scroll-mt-28 ${groupIndex === 0 ? 'mt-10' : 'mt-20'}`}>
          <h2 id={`${group.id}-title`} className={`container-custom mx-auto text-center font-light text-ink ${titleSizeClass('lg')}`}>
            <AccentTitle text={titleCase(group.title, locale)} />
          </h2>
      <div className="container-custom mx-auto mt-8 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {group.items.map((tour, itemIndex) => {
          const index = groupIndex === 0 ? itemIndex : classicTours.length + itemIndex
          const stops = getTourRouteStops(tour)
          const routeUrls = stops ? getRouteMapUrls(stops) : null
          const cardHref = tour.isCurated ? `/${locale}/contact` : `/${locale}/${tour.slug}`
          const cardAction = tour.isCurated ? t('routeRequest') : tour.pageType === 'custom-trip' ? t('createTrip') : t('details')
          const featuredImageUrl = tour.featuredImage
            ? getImageUrl(tour.featuredImage, 900, 85)
            : null
          const range = tour.pageType === 'circuit' ? circuitDurationRange(durationRows, [tour.slug], null) : null
          const promo = tour.pageType === 'circuit' ? bestPromotionFor(promotions, tour.slug) : undefined
          const slides = slideshowOn && tour.gallery?.length
            ? [featuredImageUrl ? { url: featuredImageUrl, alt: tour.featuredImage?.alt || tour.title } : null, ...tour.gallery.map((image) => ({ url: getImageUrl(image, 900, 80) || '', alt: image.alt || tour.title }))]
                .filter((slide): slide is { url: string; alt: string } => !!slide && !!slide.url)
                .filter((slide, i, all) => all.findIndex((other) => other.url === slide.url) === i)
                .slice(0, Math.max(2, Math.min(12, slideshow.maxPhotos || 6)))
            : undefined
          const durationBadge = range
            ? range.minDays === range.maxDays
              ? tc('durationDays', { days: range.minDays })
              : tc('durationRange', { min: range.minDays, max: range.maxDays })
            : null

          return (
            <TripCard
              key={tour._id}
              href={cardHref}
              title={titleCase(tour.title, locale)}
              imageUrl={featuredImageUrl}
              imageAlt={tour.featuredImage?.alt || tour.title}
              badges={[durationBadge]}
              slides={slides}
              slideshow={{ interval: slideshow.interval || 4, showArrows: !!slideshow.showArrows, showDots: slideshow.showDots !== false, labels: slideLabels }}
              promoBadge={promo ? promotionBadge(promo, locale) : null}
              highlightBadge={ofYear?.circuitSlug === tour.slug ? yearLabel : null}
              seasonBadge={tour.pageType === 'circuit' ? circuitSeasonBadge(tour.slug, locale) : null}
              tagline={tour.cardTagline}
              index={index}
              summary={tour.cardSummary || tour.excerpt}
              actionLabel={cardAction}
              placeholder={<ImagePlaceholder locale={locale} />}
              footer={
                routeUrls ? (
                  <details className="group/map mt-5 rounded-2xl border border-ink/10 bg-white/70 open:bg-white">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-ink/75 marker:hidden hover:text-accent">
                      <span className="inline-flex items-center gap-2">
                        <MapPinned size={16} aria-hidden="true" className="text-accent" />
                        {t('itinerary')}
                      </span>
                      <ChevronDown size={16} aria-hidden="true" className="transition-transform group-open/map:rotate-180" />
                    </summary>
                    <div className="px-3 pb-3">
                      <div className="relative h-44 overflow-hidden rounded-xl bg-cream">
                        <ConsentMap
                          title={`${titleCase(t('itinerary'), locale)} — ${titleCase(tour.title, locale)}`}
                          src={routeUrls.embedUrl}
                        />
                      </div>
                      <a
                        href={routeUrls.directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink hover:text-accent"
                      >
                        <ExternalLink size={13} aria-hidden="true" />
                        {t('viewRoute')}
                      </a>
                    </div>
                  </details>
                ) : null
              }
            />
          )
        })}
      </div>
        </section>
      ))}

      {/* Renvoi vers la FAQ complète (page /faq, gérée dans Sanity). */}
      <section className="container-custom mx-auto mt-14 max-w-4xl">
        <div className="flex flex-col gap-4 rounded-[2rem] bg-ink p-6 text-white sm:flex-row sm:items-center sm:justify-between md:p-10">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-1 h-6 w-6 shrink-0 text-accent-light" aria-hidden="true" />
            <div>
              <h2 className={`font-light text-white [&_.title-accent]:text-accent-light ${titleSizeClass('lg')}`}>
                <AccentTitle text={titleCase(t('faqCtaTitle'), locale)} />
              </h2>
              <p className="mt-2 leading-7 text-white/70">{t('faqCtaText')}</p>
            </div>
          </div>
          <Link
            href={`/${locale}/faq`}
            className="btn-accent shrink-0"
          >
            <LinkIcon href="/faq" />
            {t('faqCtaLink')}
          </Link>
        </div>
      </section>
    </div>
  )
}
