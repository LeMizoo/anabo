import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { GoogleSignInButton } from '@/components/customer/GoogleSignInButton'
import { googleLoginEnabled } from '@/lib/auth'
import { locales, type Locale } from '@/lib/i18n'
import { NoGoogleFallback } from '@/components/customer/NoGoogleFallback'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { getCopy } from '@/lib/copy-server'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ returnTo?: string }>
}

export const dynamic = 'force-dynamic'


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
  const text = await getCopy('loginPage', locale)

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
