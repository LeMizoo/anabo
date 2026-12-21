import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales, type Locale } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getPaymentSettings } from '@/lib/payment-settings'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'

type Props = { params: Promise<{ locale: string }> }

// Textes dans Sanity (Pages juridiques > Annulation et remboursement) ; acompte et paiement : Admin > Paiement et acompte.
export const revalidate = 300

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const c = await getLegalPage('cancellation', locale)
  if (!c) return {}
  return {
    title: c.title,
    description: c.description,
    alternates: pageAlternates(locale, '/annulation'),
    openGraph: { title: c.title, description: c.description, url: `/${locale}/annulation` },
  }
}

export default async function CancellationPage({ params }: Props) {
  const { locale } = await params
  const settings = await getPaymentSettings()
  const content = await getLegalPage('cancellation', locale, {
    deposit: settings.depositPercent,
    method: settings.method,
    phone: settings.phoneNumber,
    holder: settings.accountHolder,
  })
  if (!content) notFound()
  return <LegalPage content={content} locale={locale as Locale} />
}
