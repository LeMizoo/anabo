import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { setRequestLocale } from 'next-intl/server'
import { locales, type Locale } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getActivePromotions, offersEnabled } from '@/lib/marketing'
import { PromotionsSection } from '@/components/marketing/PromotionsSection'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { SITE_URL } from '@/lib/site'

export const revalidate = 300

type Props = { params: Promise<{ locale: string }> }

const COPY = {
  fr: { title: 'Promotions et offres spéciales', eyebrow: 'Offres du moment', intro: 'Réductions, forfaits et promotions saisonnières sur mes circuits privés avec chauffeur-guide à Madagascar. Chaque offre est précisée dans votre devis personnalisé.', meta: 'Promotions sur les circuits privés avec chauffeur-guide à Madagascar : tarifs spéciaux, forfaits et offres saisonnières.' },
  en: { title: 'Promotions and special offers', eyebrow: 'Current offers', intro: 'Discounts, packages and seasonal offers on my private tours with a driver-guide in Madagascar. Every offer is detailed in your personalised quote.', meta: 'Promotions on private driver-guide tours in Madagascar: special rates, packages and seasonal offers.' },
  it: { title: 'Promozioni e offerte speciali', eyebrow: 'Offerte del momento', intro: 'Sconti, pacchetti e promozioni stagionali sui miei circuiti privati con autista-guida in Madagascar. Ogni offerta viene precisata nel vostro preventivo personalizzato.', meta: 'Promozioni sui circuiti privati con autista-guida in Madagascar: tariffe speciali, pacchetti e offerte stagionali.' },
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  if (!locales.includes(locale as Locale)) return {}
  const t = COPY[locale as Locale]
  return { title: t.title, description: t.meta, alternates: pageAlternates(locale, '/promotions'), openGraph: { title: t.title, description: t.meta } }
}

export default async function PromotionsPage({ params }: Props) {
  const { locale: raw } = await params
  if (!locales.includes(raw as Locale)) notFound()
  // Offres masquées (Sanity > Paramètres du site > Marketing) : la page n'existe pas.
  if (!(await offersEnabled())) notFound()
  const locale = raw as Locale
  setRequestLocale(locale)
  const t = COPY[locale]
  const promotions = await getActivePromotions(locale)
  // Données structurées : une offre par promotion active (réduction, validité).
  const structuredData = promotions.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: t.title,
        itemListElement: promotions.map((promotion, index) => ({
          '@type': 'Offer',
          position: index + 1,
          name: promotion.title,
          description: [promotion.teaser, promotion.description].filter(Boolean).join(' — ') || undefined,
          url: `${SITE_URL}/${locale}/promotions`,
          ...(promotion.endDate ? { validThrough: promotion.endDate } : {}),
          ...(promotion.showPercent ? { discount: `${promotion.percent}%` } : {}),
          seller: { '@type': 'TravelAgency', name: 'ANABO Roadtrip Madagascar', url: SITE_URL },
        })),
      }
    : null

  return (
    <>
      {structuredData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      )}
      <section className="bg-cream py-16 md:py-24">
        <div className="container-custom max-w-3xl">
          <p className="eyebrow">{t.eyebrow}</p>
          <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.8rem)] font-light leading-tight text-ink"><AccentTitle text={t.title} /></h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-ink/70">{t.intro}</p>
          <ContactMeButtons locale={locale} className="mt-7" />
        </div>
      </section>
      <div className="py-14 md:py-20">
        <PromotionsSection locale={locale} title={t.eyebrow} showEmpty full />
      </div>
    </>
  )
}
