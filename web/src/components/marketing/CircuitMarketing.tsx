import Link from 'next/link'
import { BadgePercent, Quote, Star } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { sanityClient } from '@/lib/sanity'
import { bestPromotionFor, getActivePromotions, getMarketingSettings, promotionBadge } from '@/lib/marketing'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { fromSpecialPrice } from '@/lib/promo-pricing'
import { formatAmount } from '@/lib/payment-settings'
import { getApprovedCustomerTestimonials } from '@/lib/customer-testimonials'
import { testimonialTranslation, type TestimonialTranslations } from '@/lib/testimonial-translation'
import { TripadvisorLink } from '@/components/ui/TripadvisorLink'

const COPY = {
  fr: { year: (y: number | string) => `Circuit de l’année ${y}`, promo: (badge: string, title: string) => `${badge} : ${title}`, promoCta: 'Découvrir l’offre', reviews: 'Ils ont fait ce circuit', reviewsTagline: 'Invités au départ, amis à la fin !' },
  en: { year: (y: number | string) => `Tour of the year ${y}`, promo: (badge: string, title: string) => `${badge}: ${title}`, promoCta: 'Discover the offer', reviews: 'They did this tour', reviewsTagline: 'Guests at the start, friends at the end!' },
  it: { year: (y: number | string) => `Circuito dell’anno ${y}`, promo: (badge: string, title: string) => `${badge}: ${title}`, promoCta: 'Scoprite l’offerta', reviews: 'Hanno fatto questo circuito', reviewsTagline: 'Ospiti alla partenza, amici all’arrivo!' },
}

/** Pastille « Circuit de l’année » et offre en cours, sous les repères du circuit. */
export async function CircuitMarketingStrip({ slug, locale }: { slug: string; locale: Locale }) {
  const [{ circuitOfYear }, promotions] = await Promise.all([getMarketingSettings(), getActivePromotions(locale, { circuitSlug: slug })])
  const isYear = circuitOfYear?.enabled !== false && circuitOfYear?.circuitSlug === slug
  const promo = bestPromotionFor(promotions, slug)
  if (!isYear && !promo) return null
  const t = COPY[locale]
  const from = promo?.showSpecialPrice ? await fromSpecialPrice(promo, slug) : null
  const badge = promo
    ? from
      ? `${promotionBadge(promo, locale)} ${{ fr: 'dès', en: 'from', it: 'da' }[locale]} ${formatAmount(from.special, from.currency, locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR')}`
      : promotionBadge(promo, locale)
    : ''
  return (
    <div className="container-custom flex flex-wrap items-center gap-3 pt-4">
      {isYear && (
        <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          <Star className="h-4 w-4 fill-accent-light text-accent-light" aria-hidden="true" />
          {t.year(circuitOfYear?.year || new Date().getFullYear())}
        </span>
      )}
      {promo && (
        <Link href={`/${locale}/promotions`} className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow transition hover:-translate-y-0.5">
          <BadgePercent className="h-4 w-4" aria-hidden="true" />
          {t.promo(badge, promo.title)} · {t.promoCta}
        </Link>
      )}
    </div>
  )
}

type Review = { _id: string; authorName: string; authorCountry?: string; content: string; translations?: TestimonialTranslations; rating?: number; date?: string }

/** Avis réels liés au circuit (Studio > Témoignage > Circuit(s) concerné(s), et témoignages des clients publiés dans l’Admin). N’affiche rien sans avis. */
export async function CircuitReviews({ slug, locale }: { slug: string; locale: Locale }) {
  const [studio, clients] = await Promise.all([
    sanityClient
      .fetch<Review[]>(
        `*[_type == "testimonial" && !(_id in path("drafts.**")) && published != false && $slug in circuits] | order(date desc)[0...6]{ _id, authorName, authorCountry, content, translations, rating, date }`,
        { slug },
        { next: { revalidate: 300 } },
      )
      .catch(() => [] as Review[]),
    // Témoignages écrits par les clients depuis « Mes voyages » et publiés par l'équipe
    getApprovedCustomerTestimonials({ circuitSlug: slug, limit: 6 }),
  ])
  const reviews: Review[] = [...studio, ...clients]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 6)
  if (reviews.length === 0) return null
  const t = COPY[locale]
  return (
    <section id="avis" className="container-custom scroll-mt-40 py-14 md:py-20" aria-labelledby="circuit-reviews-title">
      <h2 id="circuit-reviews-title" className="text-center text-[clamp(1.8rem,3.6vw,2.8rem)] font-light text-ink"><AccentTitle text={t.reviews} /></h2>
      <p className="mt-3 text-center font-accent text-lg italic text-ink/70">{t.reviewsTagline}</p>
      <p className="mt-2 text-center"><TripadvisorLink locale={locale} className="text-accent" /></p>
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review) => (
          <figure key={review._id} className="flex flex-col rounded-[2rem] border border-ink/10 bg-white p-7 shadow-[0_24px_50px_-36px_rgba(19,48,42,0.5)]">
            <Quote className="h-7 w-7 text-accent" aria-hidden="true" />
            {typeof review.rating === 'number' && (
              <p className="mt-3 flex gap-0.5" aria-label={`${review.rating}/5`}>
                {Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < (review.rating || 0) ? 'fill-accent text-accent' : 'text-ink/20'}`} aria-hidden="true" />)}
              </p>
            )}
            <div className="mt-3 flex-1">
              <blockquote className="font-accent text-lg italic leading-relaxed text-ink/80">« {review.content} »</blockquote>
              {(() => { const tr = testimonialTranslation(review.translations, locale, review.content); return tr ? <p lang={locale} className="mt-2 text-sm leading-relaxed text-ink/65">{tr}</p> : null })()}
            </div>
            <figcaption className="mt-5 text-sm font-semibold text-ink">{review.authorName}{review.authorCountry ? <span className="font-normal text-ink/70"> · {review.authorCountry}</span> : null}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
