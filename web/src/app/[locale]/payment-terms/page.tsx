import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'

type Props = { params: Promise<{ locale: string }> }
export function generateStaticParams() { return locales.map((locale) => ({ locale })) }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const content = getLegalPage('payment-terms', locale)
  return content ? { title: content.title, description: content.description, alternates: pageAlternates(locale, '/payment-terms') } : {}
}
export default async function PaymentTermsPage({ params }: Props) {
  const { locale } = await params
  const content = getLegalPage('payment-terms', locale)
  if (!content) notFound()
  return <LegalPage content={content} />
}
