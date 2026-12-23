import { PriceBreakdown } from '@/components/pages/PriceBreakdown'
import Image from 'next/image'
import Link from 'next/link'
import { Check, ExternalLink, Star, Trees, X } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { circuitFromPrice } from '@/lib/promo-pricing'
import { formatAmount } from '@/lib/payment-settings'
import { getReviewStats } from '@/lib/review-stats'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { circuitParks } from '@/lib/mnp-parks'
import { getCatalog } from '@/lib/content'
import { getCopy } from '@/lib/copy-server'
import { copyFns, copyList, fill } from '@/lib/copy'
import { BOOK_PATH } from '@/lib/book-label'

/*
 * Fiche claire d'un circuit : prix « à partir de », ce qui est inclus et ce qui ne l'est pas,
 * note des voyageurs et lien vers le profil du chauffeur-guide.
 * Les inclusions reprennent les Conditions de paiement (« Ce que comprend le montant ») : ne rien ajouter sans source.
 */

const intlLocale = (locale: Locale) => (locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR')

export async function CircuitEssentials({ slug, locale, reviewsAnchor }: { slug: string; locale: Locale; reviewsAnchor?: string }) {
  const copy = await getCopy('circuitEssentials', locale)
  const t = copyFns(copy, { fromDetail: ['days', 'vehicle', 'capacity'], reviews: ['avg', 'count'], birds: ['n'] }, {
    lemurs: (n: number) => fill(n > 1 ? copy.lemurs : copy.lemursOne || copy.lemurs, { n }),
    includedItems: copyList(copy, 'includedItems'),
    notIncludedItems: copyList(copy, 'notIncludedItems'),
  })
  const [price, stats, catalog] = await Promise.all([circuitFromPrice(slug), getReviewStats({ circuitSlug: slug }), getCatalog()])
  const parks = circuitParks(catalog, slug)
  const quoteHref = `/${locale}/contact?circuit=${encodeURIComponent(slug)}`

  return (
    <section aria-labelledby="circuit-essentials-title" className="container-custom pt-8">
      <div className="overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-[0_24px_50px_-40px_rgba(19,48,42,0.55)]">
        <h2 id="circuit-essentials-title" className="border-b border-ink/10 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-ink/60 md:px-8">
          {t.eyebrow}
        </h2>
        <div className="grid divide-y divide-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Prix */}
          <div className="p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.price}</p>
            {price ? (
              <>
                <p className="mt-2 text-ink">
                  <span className="text-sm">{t.from} </span>
                  <span className="text-3xl font-semibold tracking-tight">{formatAmount(price.total, price.currency, intlLocale(locale))}</span>
                </p>
                <p className="mt-1 text-sm text-ink/75">{t.fromDetail(price.days, price.vehicleName, price.capacity)}</p>
                <p className="mt-3 text-[0.8rem] leading-5 text-ink/60">
                  {t.perVehicle}
                  {!price.fuelIncluded && <> {t.fuelLater}</>}
                </p>
                <PriceBreakdown breakdown={price.breakdown} locale={locale} className="mt-3" />
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-ink/75">{t.onRequest}</p>
            )}
            <QuoteRow locale={locale} className="mt-5" price={price ? { total: price.total, currency: price.currency } : undefined} priceHref={quoteHref}>
              <Link href={`/${locale}${BOOK_PATH}`} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                {t.cta}
              </Link>
            </QuoteRow>
          </div>
          {/* Inclus */}
          <div className="p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.included}</p>
            <ul className="mt-3 space-y-2.5">
              {t.includedItems.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-5 text-ink">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          {/* Non inclus + confiance */}
          <div className="flex flex-col p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.notIncluded}</p>
            <ul className="mt-3 space-y-2.5">
              {t.notIncludedItems.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-5 text-ink">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-ink/40" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href={`/${locale}/payment-terms`} className="mt-3 text-[0.8rem] font-medium text-ink/60 underline underline-offset-4 hover:text-ink">
              {t.terms}
            </Link>
            <div className="mt-auto space-y-4 pt-6">
              {stats && (
                <a href={reviewsAnchor ? `#${reviewsAnchor}` : undefined} className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="flex" aria-hidden="true">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.round(stats.average) ? 'fill-[#E9B949] text-[#E9B949]' : 'text-ink/20'}`} />
                    ))}
                  </span>
                  {t.reviews(stats.average.toLocaleString(intlLocale(locale)), stats.count)}
                </a>
              )}
              <Link href={`/${locale}/chauffeur-guide`} className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-cream/60 p-3 transition hover:border-accent/40">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-1 ring-ink/10">
                  {/* Recadrage sur le visage de Vonjy (photo en pied devant le Prado) */}
                  <Image src="/sary/vonjy-accueil.jpeg" alt="" fill sizes="160px" className="scale-[3.2] object-cover" style={{ objectPosition: '23% 60%', transformOrigin: '23% 60%' }} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.7rem] font-semibold uppercase tracking-wider text-ink/55">{t.guide}</span>
                  <span className="block text-sm font-medium leading-5 text-ink">{t.guideText}</span>
                  <span className="text-[0.8rem] font-semibold text-accent group-hover:underline">{t.guideLink} →</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
        {parks.length > 0 && (
          <div className="border-t border-ink/10 px-6 py-5 md:px-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink/70">
              <Trees className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              {t.parks}
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {parks.map((park) => (
                <li key={park.url}>
                  <a href={park.url} target="_blank" rel="noopener" className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-cream/60 px-4 py-3 transition hover:border-accent/50">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:text-accent">
                      {park.name}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                      <span className="sr-only"> {t.opensNew}</span>
                    </span>
                    <span className="mt-1 text-[0.8rem] leading-5 text-ink/70">
                      {[`${park.areaHa.toLocaleString(intlLocale(locale))} ha`, park.lemurs && t.lemurs(park.lemurs), park.birds && t.birds(park.birds)].filter(Boolean).join(' · ')}
                    </span>
                    {park.unesco && <span className="mt-1.5 self-start rounded-full bg-emerald-700/10 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-800">{t.unesco}</span>}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.8rem] leading-5 text-ink/60">{t.parksNote}</p>
          </div>
        )}
      </div>
    </section>
  )
}
