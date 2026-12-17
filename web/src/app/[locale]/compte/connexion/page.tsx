import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { GoogleSignInButton } from '@/components/customer/GoogleSignInButton'
import { googleLoginEnabled } from '@/lib/auth'
import { locales, type Locale } from '@/lib/i18n'
import { NoGoogleFallback } from '@/components/customer/NoGoogleFallback'
import { LinkIcon } from '@/components/ui/LinkIcon'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ returnTo?: string }>
}

export const dynamic = 'force-dynamic'

const copy = {
  fr: {
    title: 'Connectez-vous à My Way',
    intro: 'Retrouvez vos demandes et préparez votre prochain voyage à Madagascar.',
    signIn: 'Continuer avec Google',
    signInError: 'Une erreur est survenue. Réessayez.',
    unavailable: 'La connexion Google n’est pas encore configurée. Contactez ANABO pour obtenir de l’aide.',
    back: 'Retour au site',
    privacy: 'En continuant, votre adresse Google vérifiée sert à retrouver vos demandes ANABO.',
  },
  en: {
    title: 'Sign in to My Way',
    intro: 'Find your enquiries and plan your next trip to Madagascar.',
    signIn: 'Continue with Google',
    signInError: 'Something went wrong. Please try again.',
    unavailable: 'Google sign-in is not configured yet. Contact ANABO for help.',
    back: 'Back to the website',
    privacy: 'By continuing, your verified Google email is used to find your ANABO enquiries.',
  },
  it: {
    title: 'Accedi a My Way',
    intro: 'Ritrovate le vostre richieste e preparate il vostro prossimo viaggio in Madagascar.',
    signIn: 'Continua con Google',
    signInError: 'Si è verificato un errore. Riprovate.',
    unavailable: 'L’accesso Google non è ancora configurato. Contattate ANABO per assistenza.',
    back: 'Tornate al sito',
    privacy: 'Continuando, la vostra e-mail Google verificata viene usata per trovare le richieste ANABO.',
  },
}

function safeReturnTo(value: string | undefined, locale: Locale) {
  if (!value || !value.startsWith(`/${locale}/`) || value.startsWith('//')) return `/${locale}/compte`
  return value
}

export async function generateMetadata(): Promise<Metadata> {
  return { robots: { index: false, follow: false } }
}

export default async function CustomerSignInPage({ params, searchParams }: Props) {
  const [{ locale: localeParam }, query] = await Promise.all([params, searchParams])
  if (!locales.includes(localeParam as Locale)) notFound()
  const locale = localeParam as Locale
  const text = copy[locale]

  return (
    <main className="container-custom flex flex-1 items-center justify-center py-16">
      <section className="w-full max-w-lg rounded-3xl border border-ink/10 bg-white p-7 shadow-sm sm:p-10">
        <p className="eyebrow">My Way</p>
        <h1 className="mt-3 font-caflisch text-3xl font-normal text-[#13302A] sm:text-4xl">{text.title}</h1>
        <p className="mt-3 leading-7 text-ink/70">{text.intro}</p>
        <div className="mt-7">
          {googleLoginEnabled ? (
            <GoogleSignInButton label={text.signIn} callbackUrl={safeReturnTo(query.returnTo, locale)} errorLabel={text.signInError} />
          ) : (
            <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm leading-6 text-amber-900">{text.unavailable}</p>
          )}
        </div>
        <p className="mt-5 text-xs leading-5 text-ink/70">{text.privacy}</p>
        <NoGoogleFallback locale={locale} className="mt-6" />
        <Link href={`/${locale}`} className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#13302A] underline underline-offset-4"><LinkIcon href="/" />{text.back}</Link>
      </section>
    </main>
  )
}
