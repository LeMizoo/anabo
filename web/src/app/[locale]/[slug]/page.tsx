import { freshExperience } from '@/lib/experience'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { getImageUrl, sanityClient } from '@/lib/sanity'
import { pageBySlugQuery, circuitsQuery, discoverVideosQuery } from '@/lib/queries'
import { locales, type Locale } from '@/lib/i18n'
import type { Page, Circuit, DiscoverVideo } from '@/lib/types'
import { PageRenderer } from '@/components/pages/PageRenderer'
import { getTourRouteStops } from '@/lib/tour-routes'
import { titleCase, titleSizeClass } from '@/lib/typography'
import { ChevronDown, FileDown, MapPinned } from 'lucide-react'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { CircuitFacts } from '@/components/circuit/CircuitFacts'
import { CircuitEssentials } from '@/components/circuit/CircuitEssentials'
import { RouteTimeline } from '@/components/circuit/RouteTimeline'
import { CircuitSectionNav } from '@/components/circuit/CircuitSectionNav'
import { DayTimeline } from '@/components/circuit/DayTimeline'
import { CircuitQuoteBar } from '@/components/circuit/CircuitQuoteBar'
import { MyWayAddButton } from '@/components/customer/MyWayAddButton'
import { CircuitPlacesCarousel } from '@/components/circuit/CircuitPlacesCarousel'
import { getCatalog } from '@/lib/content'
import { CircuitMarketingStrip, CircuitReviews } from '@/components/marketing/CircuitMarketing'
import { SITE_URL } from '@/lib/site'
import { FeaturedVideoSection, featuredVideoNavLabel } from '@/components/pages/FeaturedVideoSection'
import { getCopy } from '@/lib/copy-server'
import { navigableTitle, splitCircuitModules, stopsFromDays } from '@/lib/circuit-layout'
import { getPublicCircuitDurations } from '@/lib/circuit-duration-actions'
import { circuitDurationRange } from '@/lib/duration-range'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { circuitFromPrice } from '@/lib/promo-pricing'

type Props = {
  params: Promise<{
    locale: string
    slug: string
  }>
}

async function getPage(slug: string, locale: Locale) {
  // Ancienneté de Vonjy (« 19 ans de carrière ») recalculée chaque année
  return freshExperience(await sanityClient.fetch<Page | null>(
    pageBySlugQuery,
    { slug, locale },
    { cache: 'no-store' } // 👈 Ajout crucial pour ne pas perdre les mises à jour
  ))
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { locale: localeParam, slug } = await params

  if (!locales.includes(localeParam as Locale)) {
    return {}
  }

  const locale = localeParam as Locale
  const page = await getPage(slug, locale)

  if (!page) {
    // Page inconnue : titre de la page 404 (sinon le nom du site apparaissait deux fois), jamais indexée
    const nf = await getTranslations({ locale, namespace: 'NotFound' })
    return { title: nf('title'), robots: { index: false, follow: true } }
  }

  const seo = page.seo

  // Versions linguistiques existantes de cette page (même slug) → balises hreflang.
  const availableLocales = await sanityClient.fetch<string[]>(
    `*[_type == "page" && slug.current == $slug && !(_id in path("drafts.**"))].language`,
    { slug },
  )
  const languages = Object.fromEntries(
    locales
      .filter((code) => availableLocales.includes(code))
      .map((code) => [code, `/${code}/${slug}`]),
  )

  return {
    title: seo?.metaTitle || page.title,
    description: seo?.metaDescription || page.excerpt,
    keywords: seo?.keywords,
    alternates: {
      canonical: seo?.canonicalUrl || `/${locale}/${slug}`,
      languages: { ...languages, ...(languages.en ? { 'x-default': languages.en } : {}) },
    },
    robots: seo?.noIndex
      ? {
          index: false,
          follow: false,
        }
      : undefined,
    openGraph: {
      title: seo?.metaTitle || page.title,
      description: seo?.metaDescription || page.excerpt,
      url: seo?.canonicalUrl,
      // Image de partage : « Image Open Graph » (SEO), sinon « Image principale » de la page, sinon photo du hero.
      images: shareImageOf(page),
    },
  }
}

function shareImageOf(page: Page) {
  const hero = page.modules?.find((module) => module._type === 'heroBlock') as { backgroundImage?: Parameters<typeof getImageUrl>[0] & { alt?: string } } | undefined
  const candidates = [page.seo?.ogImage, page.featuredImage, hero?.backgroundImage]
  for (const image of candidates) {
    const url = getImageUrl(image as Parameters<typeof getImageUrl>[0], 1200, 80)
    if (url) return [{ url, width: 1200, alt: (image as { alt?: string } | undefined)?.alt || page.title }]
  }
  return undefined
}

export default async function PageBySlug({ params }: Props) {
  const { locale: localeParam, slug } = await params

  if (!locales.includes(localeParam as Locale)) {
    notFound()
  }

  const locale = localeParam as Locale

  setRequestLocale(locale)
  const extras = await getCopy('circuitPageExtras', locale)

  const page = await getPage(slug, locale)

  if (!page) {
    notFound()
  }

  // Récupération des circuits pour le formulaire
  let circuits = await sanityClient.fetch<Circuit[]>(
    circuitsQuery,
    { locale },
    { cache: 'no-store' }
  )

  // 👇 SÉCURITÉ : Si aucun circuit n'est trouvé dans la langue actuelle (ex: EN ou IT),
  // on va chercher les circuits en FR pour que le menu s'affiche quand même.
  if (!circuits || circuits.length === 0) {
    circuits = await sanityClient.fetch<Circuit[]>(
      circuitsQuery,
      { locale: 'fr' },
      { cache: 'no-store' }
    )
  }

  const circuitPlaces = page.pageType === 'circuit' || page.pageType === 'custom-trip'
    ? (await getCatalog()).places.filter((place) => place.circuits.includes(slug))
    : []
  const discoverVideos = page.pageType === 'circuit' || page.pageType === 'custom-trip'
    ? (await sanityClient.fetch<DiscoverVideo[] | null>(
        discoverVideosQuery,
        {},
        { cache: 'no-store' },
      )) ?? []
    : []

  const itineraryStops = page.pageType === 'circuit' || page.pageType === 'custom-trip'
    ? getTourRouteStops(page)
    : undefined
  // Prix « dès » du circuit, collé au bouton « Réserver mon voyage » de la barre flottante
  const barPrice = page.pageType === 'circuit' ? await circuitFromPrice(slug).catch(() => null) : null
  const t = await getTranslations('tourIdeas')
  const heroModule = page.modules?.find(
    (module) => module._type === 'heroBlock' && !module.settings?.hidden,
  )
  const remainingModules = heroModule
    ? page.modules?.filter(
        (module) =>
          module !== heroModule &&
          !(
            module._type === 'headingBlock' &&
            module.title?.trim().toLowerCase() === page.title.trim().toLowerCase()
          ),
      )
    : page.modules
  // Données structurées FAQPage : toutes les questions des blocs FAQ visibles de la page.
  const faqEntities = (page.modules ?? [])
    .flatMap((module) => (module._type === 'faqBlock' && !module.settings?.hidden ? module.items ?? [] : []))
    .filter((item) => item.question && Array.isArray(item.answer))
    .map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: (item.answer as { children?: { text?: string }[] }[])
          .map((block) => (block.children ?? []).map((child) => child.text ?? '').join(''))
          .join('\n'),
      },
    }))

  const faqScript = faqEntities.length > 0 && (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqEntities }).replace(/</g, '\\u003c'),
      }}
    />
  )

  // Pages circuit : mise en page dédiée (repères, parcours, puces de navigation, frise jour par jour).
  if (page.pageType === 'circuit' && heroModule) {
    const tc = await getTranslations('circuitPage')
    const { before, intro, days, after } = splitCircuitModules(remainingModules ?? [])
    const configuredStops = (itineraryStops ?? []).map((stop) => stop.replace(/, Madagascar$/, ''))
    const stops = configuredStops.length > 1 ? configuredStops : stopsFromDays(days)
    let duration: { minDays: number; maxDays: number } | null = null
    try {
      const range = circuitDurationRange(await getPublicCircuitDurations([slug]), [slug], null)
      if (range && range.missing.length === 0) duration = { minDays: range.minDays, maxDays: range.maxDays }
    } catch {
      duration = null
    }
    const routeId = 'parcours'
    const programmeId = 'programme'
    const navItems = [
      ...before.map(navigableTitle),
      stops.length > 1 ? { id: routeId, label: tc('routeEyebrow') } : null,
      slug === 'sud-et-rn7'
        ? { id: 'video-rn7', label: featuredVideoNavLabel('rn7', await getCopy('featuredVideo', locale)) }
        : null,
      days.length > 0 ? { id: programmeId, label: tc('programmeChip') } : null,
      ...after.map(navigableTitle),
    ].filter((item): item is { id: string; label: string } => item !== null)
    const durationLabel = duration
      ? duration.minDays === duration.maxDays
        ? tc('durationDays', { days: duration.minDays })
        : tc('durationRange', { min: duration.minDays, max: duration.maxDays })
      : undefined

    return (
      <>
        <PageRenderer
          modules={[
            heroModule._type === 'heroBlock' && heroModule.ctaPrimary?.label
              ? { ...heroModule, ctaPrimary: { ...heroModule.ctaPrimary, link: `/contact?circuit=${encodeURIComponent(slug)}` } }
              : heroModule,
          ]}
          circuits={circuits}
          locale={locale}
          circuitSlug={slug}
        />
        <CircuitFacts duration={duration} dayCount={days.length} stops={stops} slug={slug} locale={locale} />
        <CircuitMarketingStrip slug={slug} locale={locale} />
        <CircuitEssentials slug={slug} locale={locale} reviewsAnchor="avis" />
        <div className="container-custom flex flex-wrap items-start justify-end gap-3 pt-4">
          {/* Fiche PDF du circuit (toujours à jour), réservée aux voyageurs qui nous ont écrit : référence de la demande ou compte My Way (Google) */}
          <a
            id="fiche"
            title={extras.sheetTitle}
            href={`/api/fiche-circuit?circuit=${encodeURIComponent(slug)}&lang=${locale}&telecharger=1`}
            rel="nofollow"
            className="inline-flex items-center gap-2 rounded-full border border-[#13302A]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#13302A] shadow-sm transition hover:border-accent hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <FileDown aria-hidden="true" className="h-4 w-4" />
            {extras.sheet}
            <span className="rounded-full bg-[#13302A]/8 px-2 py-0.5 text-[0.7rem] font-semibold text-[#13302A]/70">My Way</span>
          </a>
          <MyWayAddButton circuitSlug={slug} circuitTitle={titleCase(page.title, locale)} locale={locale} />
        </div>
        <div className="h-8 md:h-12" />
        <div className="sticky top-16 z-40 bg-cream-light/95 backdrop-blur-md sm:top-20">
          {circuits.length > 1 && (
            <nav aria-label={tc('switchCircuit')} className="container-custom border-b border-ink/5">
              <div className="flex items-center py-2">
                <details className="group relative w-full max-w-md">
                  <summary className="flex cursor-pointer list-none items-center gap-3 rounded-full border border-ink/10 bg-white/80 px-4 py-2.5 transition-colors hover:border-accent/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-details-marker]:hidden">
                    <span className="eyebrow shrink-0 !text-ink/70">{tc('switchCircuit')}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                      {titleCase(circuits.find((circuit) => circuit.slug === slug)?.title || page.title, locale)}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-ink/70 transition-transform group-open:rotate-180"
                    />
                  </summary>
                  <ul className="absolute left-0 top-full z-[60] mt-2 max-h-[min(70vh,28rem)] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-ink/10 bg-cream-light p-2 shadow-xl">
                    {circuits.map((circuit) => {
                      const isCurrent = circuit.slug === slug
                      const className = `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                        isCurrent
                          ? 'bg-accent font-semibold text-white'
                          : 'text-ink/80 hover:bg-cream hover:text-ink'
                      }`

                      return (
                        <li key={circuit.slug}>
                          <Link
                            href={`/${locale}/${circuit.slug}`}
                            aria-current={isCurrent ? 'page' : undefined}
                            className={className}
                          >
                            <LinkIcon href={`/${circuit.slug}`} className="h-3.5 w-3.5 opacity-70" />
                            {titleCase(circuit.title, locale)}
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </details>
              </div>
            </nav>
          )}
          <CircuitSectionNav items={navItems} label={tc('onThisPage')} />
        </div>
        <PageRenderer modules={before} circuits={circuits} locale={locale} circuitSlug={slug} />
        <RouteTimeline stops={stops} id={routeId} />
        {slug === 'sud-et-rn7' && (
          <FeaturedVideoSection id="video-rn7" locale={locale} variant="rn7" />
        )}
        {days.length > 0 && (
          <DayTimeline
            id={programmeId}
            days={days}
            intro={intro}
            locale={locale}
            labels={{ day: tc('dayLabel'), eyebrow: tc('dayEyebrow'), title: tc('dayTitle') }}
          />
        )}
        <CircuitPlacesCarousel circuitSlug={slug} places={circuitPlaces} locale={locale} videos={discoverVideos} />
        <PageRenderer modules={after} circuits={circuits} locale={locale} circuitSlug={slug} />
        <CircuitReviews slug={slug} locale={locale} />
        <CircuitQuoteBar
          href={`/${locale}/contact?circuit=${encodeURIComponent(slug)}`}
          title={titleCase(page.title, locale)}
          detail={durationLabel}
          cta={tc('quoteCta')}
          ctaShort={tc('quoteCtaShort')}
          hint={tc('quoteHint')}
          price={barPrice ? { total: barPrice.total, currency: barPrice.currency } : undefined}
        />
        {faqScript}
        {/* Données structurées : circuit touristique (itinéraire, durée, organisateur) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'TouristTrip',
              name: titleCase(page.title, locale),
              description: page.seo?.metaDescription || page.excerpt || undefined,
              url: `${SITE_URL}/${locale}/${slug}`,
              inLanguage: locale,
              touristType: 'Private tour with driver-guide',
              ...(duration ? { duration: `P${duration.minDays}D` } : {}),
              ...(stops.length > 1
                ? { itinerary: { '@type': 'ItemList', itemListElement: stops.map((stop, index) => ({ '@type': 'ListItem', position: index + 1, item: { '@type': 'Place', name: stop } })) } }
                : {}),
              provider: { '@type': 'TravelAgency', name: 'ANABO Roadtrip Madagascar', url: SITE_URL },
            }).replace(/</g, '\\u003c'),
          }}
        />
      </>
    )
  }

  return (
    <>
      {heroModule && (
        <PageRenderer modules={[heroModule]} circuits={circuits} locale={locale} />
      )}
      {itineraryStops && !heroModule && (
        <div className="container-custom pt-10 md:pt-14">
          <h1 className={`mx-auto max-w-5xl font-caflisch font-normal text-[#13302A] ${titleSizeClass('lg')}`}>
            <AccentTitle text={titleCase(page.title, locale)} />
          </h1>
        </div>
      )}
      {itineraryStops && (
        // Parcours indicatif : reste collé sous l'en-tête pendant tout le défilement de la page.
        <div className="sticky top-16 z-30 mt-6 border-y border-slate-200 bg-slate-50/95 shadow-sm backdrop-blur-md sm:top-20 md:mt-10">
          <div className="container-custom py-2.5 md:py-3">
            <div className="mx-auto max-w-5xl">
              <p className="text-xs leading-5 text-slate-600 sm:text-sm">{t('suggestedRoute')}</p>
              <div className="mt-1.5 flex items-center gap-2">
                <MapPinned className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <ol
                  className="-my-1 flex min-w-0 flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  aria-label={t('itinerary')}
                >
                  {itineraryStops.map((stop, index) => (
                    <li
                      key={`${stop}-${index}`}
                      className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 sm:text-sm"
                    >
                      {stop.replace(/, Madagascar$/, '')}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      )}
      <PageRenderer
        modules={remainingModules}
        circuits={circuits}
        locale={locale}
        sectionLinks={slug !== 'home'}
        // Conseils de voyage : chaque section propose de découvrir les idées de circuits
        sectionCta={slug === 'trip-guidelines' ? { label: extras.tourIdeasCta, link: '/tour-ideas' } : undefined}
      />
      {slug === 'madagascar' && (
        <FeaturedVideoSection id="video-valahara" locale={locale} variant="valahara" />
      )}
      {(page.pageType === 'circuit' || page.pageType === 'custom-trip') && (
        <CircuitPlacesCarousel circuitSlug={slug} places={circuitPlaces} locale={locale} videos={discoverVideos} />
      )}
      {faqScript}
    </>
  )
}
