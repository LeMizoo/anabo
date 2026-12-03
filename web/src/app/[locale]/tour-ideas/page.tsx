import Image from 'next/image'
import Link from 'next/link'
import type { Metadata } from 'next'
import { ExternalLink, HelpCircle, MapPinned } from 'lucide-react'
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
import { ANABO_TOUR_IDEAS_I18N } from '@/lib/anabo-curated-content'
import { LinkIcon } from '@/components/ui/LinkIcon'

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
  const curatedTours: TourIdea[] = ANABO_TOUR_IDEAS_I18N
    .filter((tour) => !existingTourSlugs.has(tour.slug))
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
    <div className="min-h-screen bg-[#F7F8FA] pb-20">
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

      <div className="container-custom mx-auto mt-10 grid gap-7 md:grid-cols-2 lg:mt-14 lg:grid-cols-3">
        {tours.map((tour) => {
          const stops = getTourRouteStops(tour)
          const routeUrls = stops ? getRouteMapUrls(stops) : null
          const cardHref = tour.isCurated ? `/${locale}/contact` : `/${locale}/${tour.slug}`
          const cardAction = tour.isCurated ? t('routeRequest') : tour.pageType === 'custom-trip' ? t('createTrip') : t('details')
          const featuredImageUrl = tour.featuredImage
            ? getImageUrl(tour.featuredImage, 900, 85)
            : null

          return (
            <article
              key={tour._id}
              className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_8px_30px_-18px_rgba(6,36,95,0.35)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_20px_45px_-22px_rgba(6,36,95,0.4)]"
            >
              <Link href={cardHref} className="flex flex-1 flex-col">
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-200">
                  {featuredImageUrl ? (
                    <Image
                      src={featuredImageUrl}
                      alt={tour.featuredImage?.alt || tour.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <ImagePlaceholder locale={locale} />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F1A]/80 via-transparent to-black/10" />
                  <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#13302A] shadow-sm">
                    {cardAction}
                  </span>
                  {tour.cardTagline && (
                    <span className="absolute right-4 top-4 max-w-[60%] rounded-full bg-[#F79A5C] px-3 py-1.5 text-right text-xs font-bold tracking-wide text-[#13302A] shadow-sm">
                      {tour.cardTagline}
                    </span>
                  )}
                  <h2 className={`absolute inset-x-5 bottom-5 font-caflisch font-normal leading-tight text-white drop-shadow ${titleSizeClass('md')}`}>
                    {titleCase(tour.title, locale)}
                  </h2>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  {(tour.cardSummary || tour.excerpt) && (
                    <p className="line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{tour.cardSummary || tour.excerpt}</p>
                  )}
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#13302A]">
                    <LinkIcon href={cardHref} label={cardAction} className="transition-transform group-hover:translate-x-0.5" />
                    {cardAction}
                  </span>
                </div>
              </Link>

              <div className="border-t border-slate-100 bg-slate-50/80 p-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-600">
                    <MapPinned size={15} aria-hidden="true" className="text-[#D2540F]" />
                    {t('itinerary')}
                  </span>
                  {routeUrls && (
                    <a
                      href={routeUrls.directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#13302A] hover:text-[#D2540F]"
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      {t('viewRoute')}
                    </a>
                  )}
                </div>
                {routeUrls ? (
                  <div className="relative h-40 overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
                    <iframe
                      title={`${titleCase(t('itinerary'), locale)} — ${titleCase(tour.title, locale)}`}
                      src={routeUrls.embedUrl}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      className="absolute inset-0 h-full w-full border-0"
                    />
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-[#F6F1E9] px-4 py-5 text-center">
                    <MapPinned className="h-5 w-5 text-[#D2540F]" aria-hidden="true" />
                    <p className="text-sm text-slate-700">{t('routeNotConfigured')}</p>
                    <Link
                      href={`/${locale}/contact`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#13302A] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E4A3F]"
                    >
                      <LinkIcon href="/contact" className="h-3.5 w-3.5" />
                      {t('routeRequest')}
                    </Link>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* Renvoi vers la FAQ complète (page /faq, gérée dans Sanity). */}
      <section className="container-custom mx-auto mt-14 max-w-4xl">
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-1 h-6 w-6 shrink-0 text-[#D2540F]" aria-hidden="true" />
            <div>
              <h2 className={`font-caflisch font-normal text-[#13302A] ${titleSizeClass('lg')}`}>
                <AccentTitle text={titleCase(t('faqCtaTitle'), locale)} />
              </h2>
              <p className="mt-2 leading-7 text-slate-600">{t('faqCtaText')}</p>
            </div>
          </div>
          <Link
            href={`/${locale}/faq`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#13302A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E4A3F]"
          >
            <LinkIcon href="/faq" />
            {t('faqCtaLink')}
          </Link>
        </div>
      </section>
    </div>
  )
}
