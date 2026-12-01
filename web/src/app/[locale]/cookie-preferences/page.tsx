import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { locales } from '@/lib/i18n'
import { pageAlternates } from '@/lib/seo'
import { getLegalPage } from '@/lib/legal-pages'
import { LegalPage } from '@/components/pages/LegalPage'
import { CookiePreferences } from '@/components/pages/CookiePreferences'

type Props = { params: Promise<{ locale: string }> }

const COPY = {
  en: { accept: 'Accept optional content', reject: 'Reject optional content', statusAccepted: 'Optional cookies have been accepted.', statusDeclined: 'Optional cookies have been rejected.', statusUnset: 'No optional-cookie choice has been recorded.', save: 'Your choice has been saved on this device.' },
  fr: { accept: 'Accepter les contenus facultatifs', reject: 'Refuser les contenus facultatifs', statusAccepted: 'Les cookies facultatifs ont été acceptés.', statusDeclined: 'Les cookies facultatifs ont été refusés.', statusUnset: 'Aucun choix concernant les cookies facultatifs n’a encore été enregistré.', save: 'Votre choix a été enregistré sur cet appareil.' },
  it: { accept: 'Accetta i contenuti facoltativi', reject: 'Rifiuta i contenuti facoltativi', statusAccepted: 'I cookie facoltativi sono stati accettati.', statusDeclined: 'I cookie facoltativi sono stati rifiutati.', statusUnset: 'Non è stata ancora registrata alcuna scelta sui cookie facoltativi.', save: 'La tua scelta è stata salvata su questo dispositivo.' },
}

export function generateStaticParams() { return locales.map((locale) => ({ locale })) }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params
  const content = getLegalPage('cookie-preferences', locale)
  return content ? { title: content.title, description: content.description, alternates: pageAlternates(locale, '/cookie-preferences') } : {}
}
export default async function CookiePreferencesPage({ params }: Props) {
  const { locale } = await params
  const content = getLegalPage('cookie-preferences', locale)
  if (!content) notFound()
  const copy = COPY[locale as keyof typeof COPY]
  return (
    <>
      <LegalPage content={content} />
      <div className="container-custom mx-auto -mt-12 max-w-4xl px-4 pb-16">
        <CookiePreferences copy={copy} />
      </div>
    </>
  )
}
