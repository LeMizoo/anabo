import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales, type Locale } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'
import { getPaymentSettings } from '@/lib/payment-settings'

type Props = { params: Promise<{ locale: string }> }
export function generateStaticParams() { return locales.map((locale) => ({ locale })) }

// Réglages de paiement relus en base toutes les 5 minutes (la page ne dépend plus de la base au moment du build)
export const revalidate = 300
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const content = await getLegalPage('payment-terms', locale)
  return content ? { title: content.title, description: content.description, alternates: pageAlternates(locale, '/payment-terms') } : {}
}
export default async function PaymentTermsPage({ params }: Props) {
  const { locale } = await params
  // Acompte, moyen et numéro de paiement : valeurs d'Admin > Paiement et acompte.
  const settings = await getPaymentSettings()
  const content = await getLegalPage('payment-terms', locale, {
    deposit: settings.depositPercent,
    method: settings.method,
    phone: settings.phoneNumber,
    holder: settings.accountHolder,
  })
  if (!content) notFound()
  return <LegalPage content={content} locale={locale as Locale} />
}
