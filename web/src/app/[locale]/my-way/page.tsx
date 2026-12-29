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
import { MyTrips } from '@/components/customer/MyTrips'
import { TripPhases } from '@/components/customer/TripPhases'
import { getCopy } from '@/lib/copy-server'

type Props = {
  params: Promise<{ locale: string }>
}

export const dynamic = 'force-dynamic'


export async function generateMetadata(): Promise<Metadata> {
  return { robots: { index: false, follow: false } }
}

export default async function MyWayPage({ params }: Props) {
  const { locale: localeParam } = await params
  if (!locales.includes(localeParam as Locale)) notFound()
  const locale = localeParam as Locale
  const text = await getCopy('myWayPage', locale)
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
            <NoGoogleFallback locale={locale} className="mt-6" secondary={{ href: '/tour-ideas', label: text.explore }} />
          </div>
          {/* Sans compte : retrouver une demande avec sa référence et son e-mail */}
          <QuoteLookupForm locale={locale} className="mt-6" />
          <div className="mt-10"><TripPhases locale={locale} /></div>
        </div>
      </main>
    )
  }

  const items = await prisma.customerCartItem.findMany({
    where: { googleSubject: account.googleSubject },
    orderBy: { createdAt: 'asc' },
    select: { circuitSlug: true, circuitTitle: true },
  })

  const trip = await getCopy('tripCompanion', locale)

  return (
    <main className="container-custom flex-1 py-12 md:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="eyebrow">ANABO · {text.title}</p>
        <h1 className="mt-3 font-caflisch text-4xl font-normal text-[#13302A] md:text-5xl">{text.title}</h1>
        <p className="mt-4 leading-7 text-ink/70">{text.intro}</p>
        <p className="mt-5 text-sm text-ink/70">{text.account}: {account.name || account.email}</p>
        {/* Le voyage d'abord (avant, pendant, après), puis les circuits choisis */}
        <div className="mt-8"><MyTrips locale={locale} /></div>
        <h2 className="mb-4 mt-10 font-sans text-xl font-semibold text-ink">{trip.myCircuits}</h2>
        <MyWayCart items={items} locale={locale} />
        <Link href={`/${locale}/compte`} className="mt-8 inline-block text-sm font-semibold text-[#13302A] underline underline-offset-4">{text.accountLink}</Link>
      </div>
    </main>
  )
}
