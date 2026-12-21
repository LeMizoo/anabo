import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { HomeHero } from '@/components/home/HomeHero'
import { VonjyIntroduction } from '@/components/home/VonjyIntroduction'
import { HomeFaqSection } from '@/components/home/HomeFaqSection'
import { CircuitOfYearSection } from '@/components/marketing/CircuitOfYearSection'
import { PromotionsSection } from '@/components/marketing/PromotionsSection'
import { JotformWidget } from '@/components/pages/JotformWidget'
import { PageRenderer } from '@/components/pages/PageRenderer'
import { sanityClient, getImageUrl } from '@/lib/sanity'
import { circuitsQuery, homeIntroQuery, homePageQuery } from '@/lib/queries'
import { locales, type Locale } from '@/lib/i18n'
import type { HomePage, HeroBlock, Circuit, HomeIntro } from '@/lib/types'
import { titleCase, titleSizeClass } from '@/lib/typography'
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION } from '@/lib/site'
import { getLegalIdentity } from '@/lib/legal-identity'
import { pageAlternates } from '@/lib/seo'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { locale: localeParam } = await params

  if (!locales.includes(localeParam as Locale)) {
    return {}
  }

  setRequestLocale(localeParam as Locale)

  const [t, homePage] = await Promise.all([
    getTranslations('metadata'),
    sanityClient.fetch<HomePage | null>(homePageQuery, { locale: localeParam }),
  ])
  const hero = homePage?.modules?.find(
    (module): module is HeroBlock => module._type === 'heroBlock',
  )
  // Image de partage : « Image principale » de la page d'accueil dans Sanity, sinon la photo du hero.
  const shareImage = getImageUrl(homePage?.featuredImage, 1200, 80)
    || (hero?.backgroundImage?.asset?.url ? getImageUrl(hero.backgroundImage.asset.url, 1200, 80) : null)

  return {
    title: { absolute: SITE_NAME },
    description: t('description'),
    alternates: pageAlternates(localeParam, ''),
    openGraph: {
      type: 'website',
      url: `${SITE_URL}/${localeParam}`,
      siteName: SITE_NAME,
      locale: localeParam,
      title: SITE_NAME,
      description: t('description'),
      ...(shareImage
        ? { images: [{ url: shareImage, width: 1200, alt: homePage?.featuredImage?.alt || hero?.backgroundImage?.alt || SITE_NAME }] }
        : {}),
    },
  }
}

export default async function HomePage({ params }: Props) {
  const { locale: localeParam } = await params

  if (!locales.includes(localeParam as Locale)) {
    notFound()
  }

  const locale = localeParam as Locale

  setRequestLocale(locale)

  const [homePage, circuits, t, homeIntro] = await Promise.all([
    sanityClient.fetch<HomePage | null>(
      homePageQuery,
      { locale },
    ),
    sanityClient.fetch<Circuit[]>(
      circuitsQuery,
      { locale },
    ),
    getTranslations('home'),
    sanityClient.fetch<HomeIntro | null>(homeIntroQuery).catch(() => null),
  ])

  const hero = homePage?.modules?.find(
    (module): module is HeroBlock => module._type === 'heroBlock',
  )

  const otherModules = (homePage?.modules ?? []).filter(
    (module) => module._type !== 'heroBlock',
  )

  const hasTripadvisorBlock = otherModules.some(
    (module) => module._type === 'tripadvisorBlock',
  )

  const siteUrl = SITE_URL

  // Données structurées : l'agence de location de voiture avec chauffeur-guide (identité : Paramètres du site > Identité légale).
  const LEGAL_IDENTITY = await getLegalIdentity()
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': `${siteUrl}/#organization`,
    name: SITE_NAME,
    legalName: LEGAL_IDENTITY.legalName,
    url: `${siteUrl}/${locale}`,
    description: SITE_DESCRIPTION,
    telephone: LEGAL_IDENTITY.phone,
    email: LEGAL_IDENTITY.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Itaosy',
      addressLocality: 'Antananarivo',
      postalCode: '102',
      addressCountry: 'MG',
    },
    areaServed: { '@type': 'Country', name: 'Madagascar' },
    knowsLanguage: ['mg', 'fr', 'en', 'it'],
  }

  if (!hero) {
    return (
      <section className="container-custom py-20">
        <h1 className={`font-bold ${titleSizeClass('xl')}`}>
          <AccentTitle text={titleCase(t('fallbackTitle'), locale)} />
        </h1>
        <p className="mt-4 text-gray-600">
          {t('fallbackDescription')}
        </p>
      </section>
    )
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
      <HomeHero hero={hero} settings={hero.settings} locale={locale} badge={hero.badge || homeIntro?.[locale]?.heroBadge} />
      {/* Présentation de Vonjy : bloc de la page Accueil s'il existe (placé où l'on veut), sinon l'ancien réglage des Paramètres du site. */}
      {!otherModules.some((module) => module._type === 'vonjyIntroBlock') && <VonjyIntroduction locale={locale} intro={homeIntro} />}
      {/* Circuit de l’année puis offres du moment (n’affichent rien s’ils ne sont pas configurés) :
          à leur place fixe, sauf si la page Accueil a leur bloc (déplaçable dans Studio). */}
      {!otherModules.some((module) => module._type === 'circuitOfYearBlock') && <CircuitOfYearSection locale={locale} />}
      {!otherModules.some((module) => module._type === 'promotionsBlock') && <div className="pb-6"><PromotionsSection locale={locale} limit={3} /></div>}

      <PageRenderer
        modules={otherModules}
        circuits={circuits}
        locale={locale}
      />

      {/* Mini-FAQ et avis Tripadvisor : à leur place fixe, sauf si la page Accueil a leur bloc (déplaçable dans Studio). */}
      {!otherModules.some((module) => module._type === 'homeFaqBlock') && <HomeFaqSection locale={locale} />}

      {!hasTripadvisorBlock && <JotformWidget />}
    </>
  )
}
