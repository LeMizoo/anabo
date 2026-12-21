import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { GoogleSignInButton } from '@/components/customer/GoogleSignInButton'
import { CustomerSignOutButton } from '@/components/customer/CustomerSignOutButton'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { googleLoginEnabled, auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatMgDate, formatTimestamp, formatTripDate } from '@/lib/datetime'
import { depositAmount, formatAmount, getPaymentSettings } from '@/lib/payment-settings'
import { OFFICIAL_CONTACT } from '@/lib/contact'
import { locales, type Locale } from '@/lib/i18n'
import { NoGoogleFallback } from '@/components/customer/NoGoogleFallback'
import { QuoteLookupForm } from '@/components/customer/QuoteLookupForm'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { TestimonialForm } from '@/components/customer/TestimonialForm'
import { canWriteTestimonial, defaultAuthorName } from '@/lib/customer-testimonials'
import { getCopy } from '@/lib/copy-server'

type Props = {
  params: Promise<{ locale: string }>
}

export const dynamic = 'force-dynamic'


export async function generateMetadata(): Promise<Metadata> {
  return { robots: { index: false, follow: false } }
}

export default async function CustomerAccountPage({ params }: Props) {
  const { locale: localeParam } = await params
  if (!locales.includes(localeParam as Locale)) notFound()
  const locale = localeParam as Locale
  const text = await getCopy('accountPage', locale)
  const stamp = await getCopy('timestamp', locale)
  const session = await auth()
  const account = await getCurrentCustomerAccount()

  if (!account) {
    const returnTo = `/${locale}/compte`
    return (
      <main className="container-custom flex-1 py-12 md:py-16">
        <div className="mx-auto max-w-3xl">
          <p className="eyebrow">ANABO · My Way</p>
          <h1 className="mt-3 font-caflisch text-4xl font-normal text-[#13302A] md:text-5xl">{text.title}</h1>
          <p className="mt-4 leading-7 text-ink/70">{text.intro}</p>
          {session?.user?.role && session.user.role !== 'CLIENT' ? (
            <div className="mt-6 max-w-lg rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <p className="mb-5 text-sm text-ink/70">{text.signIn}</p>
              {googleLoginEnabled ? (
                <GoogleSignInButton label={text.connect} callbackUrl={returnTo} errorLabel={text.signInError} />
              ) : (
                <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{text.unavailable}</p>
              )}
              <div className="mt-4"><CustomerSignOutButton label={text.signOut} /></div>
            </div>
          ) : (
            <div className="mt-7 max-w-lg rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
              <p className="mb-5 text-ink/70">{text.signIn}</p>
              {googleLoginEnabled ? (
                <GoogleSignInButton label={text.connect} callbackUrl={returnTo} errorLabel={text.signInError} />
              ) : (
                <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{text.unavailable}</p>
              )}
              <NoGoogleFallback locale={locale} className="mt-6" />
            </div>
          )}
          <QuoteLookupForm locale={locale} className="mt-6 max-w-lg" />
        </div>
      </main>
    )
  }

  const [quotes, payment] = await Promise.all([
    prisma.quoteRequest.findMany({
      where: { email: account.email },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        country: true,
        reference: true,
        status: true,
        locale: true,
        circuitTitle: true,
        startDate: true,
        endDate: true,
        adults: true,
        children: true,
        message: true,
        quoteDetails: true,
        quoteTotalAmount: true,
        quoteCurrency: true,
        depositPaidAt: true,
        balancePaidAt: true,
        clientAcceptedAt: true,
        confirmedAt: true,
        createdAt: true,
      },
    }),
    getPaymentSettings(),
  ])
  const dateLocale = locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR'
  // Témoignages déjà écrits pour les voyages confirmés (table absente avant la migration 0027 : aucun)
  const confirmedIds = quotes.filter((q) => canWriteTestimonial(q.status)).map((q) => q.id)
  const testimonials = confirmedIds.length
    ? await prisma.customerTestimonial
        .findMany({ where: { quoteId: { in: confirmedIds } }, select: { quoteId: true, status: true, authorName: true, authorCountry: true, rating: true, content: true } })
        .catch(() => [])
    : []
  const testimonialByQuote = new Map(testimonials.map((item) => [item.quoteId, item]))

  return (
    <main className="container-custom flex-1 py-12 md:py-16">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">ANABO · My Way</p>
            <h1 className="mt-3 font-caflisch text-4xl font-normal text-[#13302A] md:text-5xl">{text.title}</h1>
            <p className="mt-4 max-w-2xl leading-7 text-ink/70">{text.intro}</p>
          </div>
          <CustomerSignOutButton label={text.signOut} />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm">
          <span className="text-ink/70">{text.account}: <strong className="font-medium text-ink">{account.email}</strong></span>
          <Link href={`/${locale}/my-way`} className="inline-flex items-center gap-2 font-semibold text-[#13302A] underline underline-offset-4"><LinkIcon href="/my-way" />{text.myWay}</Link>
        </div>

        {quotes.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-ink/10 bg-white p-6 text-ink/70">{text.noRequests}</p>
        ) : (
          <div className="mt-8 space-y-5">
            {quotes.map((quote) => {
              const deposit = depositAmount(quote.quoteTotalAmount, payment.depositPercent)
              const balance = quote.quoteTotalAmount !== null && deposit !== null
                ? Math.max(0, quote.quoteTotalAmount - deposit)
                : null
              const currency = quote.quoteCurrency || 'EUR'

              return (
                <article key={quote.reference} className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 p-5 sm:p-6">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink/70">{quote.reference}</p>
                      <h2 className="mt-2 text-xl font-semibold text-[#13302A]">{quote.circuitTitle || text.title}</h2>
                      <p className="mt-2 text-sm text-ink/70">{text.requested}: {formatTimestamp(quote.createdAt, locale, stamp)}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${quote.status === 'CONFIRME' ? 'bg-green-50 text-green-800' : quote.status === 'PERDU' ? 'bg-gray-100 text-gray-600' : 'bg-amber-50 text-amber-900'}`}>
                      {text[`status_${quote.status}`]}
                    </span>
                  </div>

                  <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{text.dates}</h3>
                      <p className="mt-2 text-sm text-ink/70">
                        {quote.startDate ? formatTripDate(quote.startDate, locale) : '—'}
                        {quote.endDate ? ` – ${formatTripDate(quote.endDate, locale)}` : ''}
                      </p>
                      <p className="mt-3 text-sm text-ink/70">
                        {text.travelers}: {quote.adults} {text.adults}
                        {quote.children > 0 ? ` · ${quote.children} ${text.children}` : ''}
                      </p>
                      {quote.clientAcceptedAt && (
                        <p className="mt-3 text-sm text-green-800">{text.accepted}: {formatTimestamp(quote.clientAcceptedAt, locale, stamp)}</p>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-ink">{text.total}</h3>
                      <p className="mt-2 text-lg font-semibold text-[#13302A]">
                        {quote.quoteTotalAmount !== null ? formatAmount(quote.quoteTotalAmount, currency, dateLocale) : '—'}
                      </p>
                      {deposit !== null && (
                        <div className="mt-3 space-y-2 text-sm">
                          <p className="flex flex-wrap justify-between gap-2">
                            <span>{text.deposit}: {formatAmount(deposit, currency, dateLocale)}</span>
                            <span className={quote.depositPaidAt ? 'font-medium text-green-800' : 'text-ink/70'}>
                              {quote.depositPaidAt ? `${text.received} ${formatMgDate(quote.depositPaidAt, locale)}` : text.pending}
                            </span>
                          </p>
                          {balance !== null && (
                            <p className="flex flex-wrap justify-between gap-2">
                              <span>{text.balance}: {formatAmount(balance, currency, dateLocale)}</span>
                              <span className={quote.balancePaidAt ? 'font-medium text-green-800' : 'text-ink/70'}>
                                {quote.balancePaidAt ? `${text.received} ${formatMgDate(quote.balancePaidAt, locale)}` : text.pending}
                              </span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {(quote.quoteDetails || quote.message) && (
                    <details className="border-t border-ink/10 px-5 py-4 sm:px-6">
                      <summary className="cursor-pointer text-sm font-semibold text-[#13302A]">{quote.quoteDetails ? text.proposal : text.yourMessage}</summary>
                      <div className="mt-4 space-y-4 whitespace-pre-wrap text-sm leading-6 text-ink/75">
                        {quote.quoteDetails && <p>{quote.quoteDetails}</p>}
                        {quote.message && <p><strong>{text.yourMessage}:</strong>{'\n'}{quote.message}</p>}
                      </div>
                    </details>
                  )}

                  {canWriteTestimonial(quote.status) && (() => {
                    const written = testimonialByQuote.get(quote.id)
                    return (
                      <TestimonialForm
                        locale={locale}
                        reference={quote.reference}
                        status={(written?.status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined) ?? null}
                        defaults={{
                          authorName: written?.authorName ?? defaultAuthorName(quote.firstName, quote.lastName),
                          authorCountry: written?.authorCountry ?? quote.country ?? '',
                          rating: written?.rating ?? 5,
                          content: written?.content ?? '',
                        }}
                      />
                    )
                  })()}
                </article>
              )
            })}
          </div>
        )}

        <p className="mt-8 text-sm text-ink/70">
          {text.contact}:{' '}
          <a href={`mailto:${OFFICIAL_CONTACT.companyEmail}`} className="font-medium text-[#13302A] underline underline-offset-4">{OFFICIAL_CONTACT.companyEmail}</a>
        </p>
      </div>
    </main>
  )
}
