import { seasonInitScript } from '@/lib/season'
import { imageLoadingScript } from '@/lib/image-loading'
import { OfflineNotice } from '@/components/ui/OfflineNotice'
import { InstallPrompt } from '@/components/ui/InstallPrompt'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from 'next-intl/server'
import { notFound } from 'next/navigation'
import { ThemeProvider } from 'next-themes'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { CookieBanner } from '@/components/layout/CookieBanner' // 👈 Import ajouté
import { FloatingWhatsApp } from '@/components/layout/FloatingWhatsApp'
import { OFFICIAL_CONTACT } from '@/lib/contact'
import { locales, type Locale } from '@/lib/i18n'
import { sanityClient } from '@/lib/sanity'
import { siteSettingsQuery } from '@/lib/queries'
import { getCatalog } from '@/lib/content'
import { isComingSoon } from '@/lib/coming-soon'
import { siteFromPrice } from '@/lib/promo-pricing'
import { FromPriceProvider } from '@/components/ui/FromPrice'
import type { SiteSettings } from '@/lib/types'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { fontVariables } from '@/lib/fonts'
import { RightClickGuard } from '@/components/layout/RightClickGuard'
import { PublicEnhancements } from '@/components/layout/PublicEnhancements'
import { FestiveGreeting } from '@/components/layout/FestiveGreeting'
import { PublicNews } from '@/components/layout/PublicNews'

type Props = {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}

export const revalidate = 300

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { locale: localeParam } = await params

  if (!locales.includes(localeParam as Locale)) {
    return {}
  }

  const locale = localeParam as Locale
  setRequestLocale(locale)

  const t = await getTranslations('metadata')
  const siteUrl = SITE_URL

  return {
    title: {
      template: `%s | ${SITE_NAME}`,
      default: SITE_NAME,
    },
    description: t('description'),
    // Fiche de l'application Android « ANABO Roadtrip »
    manifest: '/manifest.webmanifest',
    // Pas de canonical ici : chaque page déclare la sienne (sinon toutes
    // les pages pointeraient vers l'accueil et seraient vues comme doublons).
    openGraph: {
      type: 'website',
      url: `${siteUrl}/${locale}`,
      siteName: SITE_NAME,
      locale,
      title: SITE_NAME,
      description: t('description'),
    },
    twitter: {
      card: 'summary_large_image',
      title: SITE_NAME,
      description: t('description'),
    },
  }
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: localeParam } = await params

  if (!locales.includes(localeParam as Locale)) {
    notFound()
  }

  const locale = localeParam as Locale
  setRequestLocale(locale)

  const [messages, settings, catalog] = await Promise.all([
    getMessages(),
    sanityClient.fetch<SiteSettings | null>(siteSettingsQuery),
    getCatalog(),
  ])

  // Prix « dès » affiché à côté de chaque bouton « Réserver mon voyage » (circuits « Bientôt » exclus)
  const fromPrice = await siteFromPrice(Object.keys(catalog.circuits).filter((slug) => !isComingSoon(catalog, slug)).sort()).catch(() => null)

  const nav = (messages as { nav: Record<string, string> }).nav

  return (
    <html lang={locale} className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Applique la couleur de saison choisie avant l'affichage (pas de clignotement) */}
        <script dangerouslySetInnerHTML={{ __html: seasonInitScript + ';' + imageLoadingScript }} />
        <link rel="preload" href="/loader-4x4.svg" as="image" type="image/svg+xml" />
      </head>
      <body className="font-sans antialiased">
        <NextIntlClientProvider messages={messages}>
          <FromPriceProvider value={fromPrice}>
          {/* 👇 Le ThemeProvider englobe tout le contenu pour gérer le mode sombre 👇 */}
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
            {/* On ajoute les classes de fond et de texte de base + transition */}
            <div data-site="public" className="flex min-h-screen flex-col bg-cream-light text-ink transition-colors duration-300 dark:bg-gray-900 dark:text-gray-100">
              <Header settings={settings} />
              <main className="flex-1">{children}</main>
              <Footer settings={settings} />
              <RightClickGuard />
              <PublicEnhancements locale={locale} />
              <FloatingWhatsApp
                phone={settings?.whatsappNumber || OFFICIAL_CONTACT.whatsapp}
                callPhone={settings?.contactPhone || OFFICIAL_CONTACT.driverGuidePhone}
                email={settings?.driverGuideEmail || OFFICIAL_CONTACT.driverGuideEmail}
                enabled={settings?.showFloatingWhatsapp !== false}
                locale={locale}
              />
          
              {/* 👇 Bandeau de cookies ajouté ici 👇 */}
              <CookieBanner />
              <FestiveGreeting locale={locale} />
              <PublicNews locale={locale} circuitSlugs={Object.keys(catalog.circuits)} />
              {/* Bandeau « hors ligne » + page hors ligne (service worker) */}
              <OfflineNotice
                offlineText={nav.offline}
                savedPagesText={nav.offlineSavedPages}
                cachedText={nav.offlineCached}
                blockedText={nav.offlineBlocked}
                backOnlineText={nav.backOnline}
                locale={locale}
                refreshOnReconnect
                serviceWorker={{ url: '/sw.js', scope: '/' }}
                requireConsent
              />
              {/* Message « Installer sur l'appareil » (reste affiché jusqu'au choix du visiteur) */}
              <InstallPrompt
                storageKey="anabo-install-site"
                icon="/app-icons/roadtrip-192.png"
                title={nav.installTitle}
                text={nav.installText}
                installLabel={nav.installButton}
                laterLabel={nav.installLater}
                iosText={nav.installIos}
                iosOkLabel={nav.installIosOk}
                waitForCookieConsent
              />
            </div>
          </ThemeProvider>
          </FromPriceProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}