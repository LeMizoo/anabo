import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'

type Props = { params: Promise<{ locale: string }> }

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const content = getLegalPage('privacy-policy', locale)
  if (!content) return {}
  return { title: content.title, description: content.description, alternates: pageAlternates(locale, '/privacy-policy') }
}

export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params
  const content = getLegalPage('privacy-policy', locale)
  if (!content) notFound()
  return <LegalPage content={content} />
}
