import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { GoogleSignInButton } from '@/components/customer/GoogleSignInButton'
import { MyWayCart } from '@/components/customer/MyWayCart'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { googleLoginEnabled } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { locales, type Locale } from '@/lib/i18n'
import { GuestMyWayCart } from '@/components/customer/GuestMyWayCart'
import { NoGoogleFallback } from '@/components/customer/NoGoogleFallback'
import { QuoteLookupForm } from '@/components/customer/QuoteLookupForm'
import { LinkIcon } from '@/components/ui/LinkIcon'

type Props = {
  params: Promise<{ locale: string }>
}

export const dynamic = 'force-dynamic'

const copy = {
  fr: {
    title: 'My Way',
    intro: 'Vos circuits choisis, réunis au même endroit. Préparez votre voyage puis demandez un devis.',
    account: 'Compte connecté',
    signIn: 'Connectez-vous avec Google pour retrouver votre panier sur vos appareils et suivre vos demandes.',
    connect: 'Continuer avec Google',
    signInError: 'Une erreur est survenue. Réessayez.',
    unavailable: 'La connexion Google n’est pas encore configurée.',
    explore: 'Découvrir les circuits',
    accountLink: 'Voir mes demandes et voyages',
  },
  en: {
    title: 'My Way',
    intro: 'Your selected tours, together in one place. Plan your trip and then request a quote.',
    account: 'Signed-in account',
    signIn: 'Sign in with Google to keep your basket across devices and follow your enquiries.',
    connect: 'Continue with Google',
    signInError: 'Something went wrong. Please try again.',
    unavailable: 'Google sign-in is not configured yet.',
    explore: 'Explore the tours',
    accountLink: 'View my enquiries and trips',
  },
  it: {
    title: 'My Way',
    intro: 'I circuiti scelti, tutti in un unico posto. Prepara il viaggio e poi richiedi un preventivo.',
    account: 'Account connesso',
    signIn: 'Accedi con Google per ritrovare il carrello sui tuoi dispositivi e seguire le tue richieste.',
    connect: 'Continua con Google',
    signInError: 'Si è verificato un errore. Riprova.',
    unavailable: 'L’accesso Google non è ancora configurato.',
    explore: 'Scopri i circuiti',
    accountLink: 'Vedi le mie richieste e i miei viaggi',
  },
}

export async function generateMetadata(): Promise<Metadata> {
  return { robots: { index: false, follow: false } }
}

export default async function MyWayPage({ params }: Props) {
  const { locale: localeParam } = await params
  if (!locales.includes(localeParam as Locale)) notFound()
  const locale = localeParam as Locale
  const text = copy[locale]
  const account = await getCurrentCustomerAccount()

  if (!account) {
    return (
      <main className="container-custom flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">ANABO · {text.title}</p>
          <h1 className="mt-3 font-caflisch text-4xl font-normal text-[#13302A] md:text-5xl">{text.title}</h1>
          <p className="mt-4 max-w-2xl leading-7 text-ink/70">{text.intro}</p>
          {/* Circuits ajoutés sans connexion (gardés sur cet appareil) */}
          <GuestMyWayCart locale={locale} />
          <div className="mt-8 rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
            <p className="mb-5 text-ink/70">{text.signIn}</p>
            {googleLoginEnabled ? (
              <GoogleSignInButton label={text.connect} callbackUrl={`/${locale}/my-way`} errorLabel={text.signInError} />
            ) : (
              <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{text.unavailable}</p>
            )}
            <NoGoogleFallback locale={locale} className="mt-6" />
          </div>
          {/* Sans compte : retrouver une demande avec sa référence et son e-mail */}
          <QuoteLookupForm locale={locale} className="mt-6" />
          <Link href={`/${locale}/tour-ideas`} className="btn-ink mt-6 inline-flex"><LinkIcon href="/tour-ideas" />{text.explore}</Link>
        </div>
      </main>
    )
  }

  const items = await prisma.customerCartItem.findMany({
    where: { googleSubject: account.googleSubject },
    orderBy: { createdAt: 'asc' },
    select: { circuitSlug: true, circuitTitle: true },
  })

  return (
    <main className="container-custom flex-1 py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">ANABO · {text.title}</p>
        <h1 className="mt-3 font-caflisch text-4xl font-normal text-[#13302A] md:text-5xl">{text.title}</h1>
        <p className="mt-4 leading-7 text-ink/70">{text.intro}</p>
        <p className="mt-5 text-sm text-ink/55">{text.account}: {account.name || account.email}</p>
        <MyWayCart items={items} locale={locale} />
        <Link href={`/${locale}/compte`} className="mt-8 inline-block text-sm font-semibold text-[#13302A] underline underline-offset-4">{text.accountLink}</Link>
      </div>
    </main>
  )
}
