import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, CalendarClock, Tag } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { getActivePromotions, promotionBadge, type ActivePromotion } from '@/lib/marketing'
import { getImageUrl } from '@/lib/sanity'
import { AccentTitle } from '@/components/ui/AccentTitle'

const COPY = {
  fr: { title: 'Nos offres du moment', cta: 'Demander un devis', until: 'Jusqu’au', all: 'Tous les circuits', empty: 'Aucune offre en cours pour le moment : écrivez-moi, je vous propose le meilleur tarif pour vos dates.', kinds: { special: 'Offre spéciale', discount: 'Réduction', package: 'Forfait', seasonal: 'Promotion saisonnière' }, note: 'Réduction appliquée par Vonjy dans votre devis personnalisé.', noteSpecial: 'Tarif spécial communiqué dans votre devis personnalisé.' },
  en: { title: 'Our current offers', cta: 'Request a quote', until: 'Until', all: 'All tours', empty: 'No offer running right now: write to me and I will suggest the best price for your dates.', kinds: { special: 'Special offer', discount: 'Discount', package: 'Package', seasonal: 'Seasonal offer' }, note: 'Discount applied by Vonjy in your personalised quote.', noteSpecial: 'Special rate given in your personalised quote.' },
  it: { title: 'Le nostre offerte del momento', cta: 'Richiedi un preventivo', until: 'Fino al', all: 'Tutti i circuiti', empty: 'Nessuna offerta in corso al momento: scrivimi e ti propongo la tariffa migliore per le tue date.', kinds: { special: 'Offerta speciale', discount: 'Sconto', package: 'Pacchetto', seasonal: 'Offerta stagionale' }, note: 'Sconto applicato da Vonjy nel tuo preventivo personalizzato.', noteSpecial: 'Tariffa speciale comunicata nel tuo preventivo personalizzato.' },
}

const formatDay = (iso: string, locale: Locale) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Lien de devis : circuit présélectionné et offre mentionnée dans la demande. */
export function promotionQuoteHref(locale: Locale, promotion: ActivePromotion) {
  const params = new URLSearchParams()
  if (promotion.circuits.length === 1) params.set('circuit', promotion.circuits[0])
  params.set('promo', promotion.showPercent ? `${promotion.title} (−${promotion.percent} %)` : promotion.title)
  return `/${locale}/contact?${params.toString()}`
}

export function PromotionCard({ promotion, locale, full = false }: { promotion: ActivePromotion; locale: Locale; full?: boolean }) {
  const t = COPY[locale]
  const image = promotion.imageUrl ? getImageUrl(promotion.imageUrl, 900, 80) : null
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-[0_24px_50px_-36px_rgba(19,48,42,0.5)]">
      <div className="relative aspect-[16/10] overflow-hidden bg-cream">
        {image && (
          <Image src={image} alt={promotion.imageAlt || promotion.title} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-[1200ms] group-hover:scale-105" style={{ objectPosition: promotion.objectPosition }} />
        )}
        <span className="absolute left-4 top-4 rounded-full bg-accent px-4 py-1.5 text-base font-bold text-white shadow-lg">{promotionBadge(promotion, locale)}</span>
        <span className="absolute right-4 top-4 rounded-full bg-cream-light/90 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink">{t.kinds[promotion.kind || 'discount']}</span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-[clamp(1.25rem,2vw,1.6rem)] font-normal leading-tight text-ink"><AccentTitle text={promotion.title} /></h3>
        {promotion.teaser && <p className="mt-2 font-medium text-ink/80">{promotion.teaser}</p>}
        {promotion.description && <p className={`mt-3 whitespace-pre-line leading-7 text-ink/70 ${full ? '' : 'line-clamp-4'}`}>{promotion.description}</p>}
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
          {promotion.endDate && (
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-accent" aria-hidden="true" />{t.until} {formatDay(promotion.endDate, locale)}</span>
          )}
          <span className="inline-flex items-center gap-1.5"><Tag className="h-4 w-4 text-accent" aria-hidden="true" />{promotion.circuits.length ? `${promotion.circuits.length} circuit${promotion.circuits.length > 1 ? 's' : ''}` : t.all}</span>
        </div>
        {promotion.conditions && <p className="mt-3 text-xs leading-5 text-ink/50">{promotion.conditions}</p>}
        <div className="mt-auto pt-5">
          <Link href={promotionQuoteHref(locale, promotion)} className="btn-accent">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            {promotion.ctaLabel || t.cta}
          </Link>
          <p className="mt-2 text-xs text-ink/45">{promotion.showPercent ? t.note : t.noteSpecial}</p>
        </div>
      </div>
    </article>
  )
}

/** Section « Nos offres du moment » : bloc Studio, page Promotions. N’affiche rien sans offre active (sauf showEmpty). */
export async function PromotionsSection({
  locale,
  title,
  description,
  limit,
  circuitSlug,
  showEmpty = false,
  full = false,
}: {
  locale: Locale
  title?: string
  description?: string
  limit?: number
  circuitSlug?: string
  showEmpty?: boolean
  /** Description complète (page Promotions) plutôt que résumée */
  full?: boolean
}) {
  const t = COPY[locale]
  const promotions = (await getActivePromotions(locale, { circuitSlug })).slice(0, limit || 12)
  if (promotions.length === 0 && !showEmpty) return null
  return (
    <section className="container-custom">
      <div className="mx-auto mb-10 max-w-3xl text-center">
        <h2 className="text-[clamp(1.9rem,4vw,3rem)] font-light text-ink"><AccentTitle text={title || t.title} /></h2>
        {description && <p className="mt-3 leading-7 text-ink/65">{description}</p>}
      </div>
      {promotions.length === 0 ? (
        <p className="mx-auto max-w-xl rounded-2xl border border-dashed border-ink/15 bg-white p-6 text-center text-ink/70">{t.empty}</p>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {promotions.map((promotion) => <PromotionCard key={promotion.id} promotion={promotion} locale={locale} full={full} />)}
        </div>
      )}
    </section>
  )
}
