import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales, type Locale } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'
import { CookiePreferences } from '@/components/pages/CookiePreferences'

type Props = { params: Promise<{ locale: string }> }


// Textes relus dans Sanity toutes les 5 minutes (et aussitôt après une publication, via le webhook).
export const revalidate = 300
export function generateStaticParams() { return locales.map((locale) => ({ locale })) }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const content = await getLegalPage('cookie-preferences', locale)
  return content ? { title: content.title, description: content.description, alternates: pageAlternates(locale, '/cookie-preferences') } : {}
}
export default async function CookiePreferencesPage({ params }: Props) {
  const { locale } = await params
  const content = await getLegalPage('cookie-preferences', locale)
  if (!content) notFound()
  return (
    <>
      <LegalPage content={content} locale={locale as Locale} />
      <div className="container-custom mx-auto -mt-12 max-w-4xl px-4 pb-16">
        <CookiePreferences />
      </div>
    </>
  )
}
