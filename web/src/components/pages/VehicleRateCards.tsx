import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, ShipWheel } from 'lucide-react'
import { getImageUrl } from '@/lib/sanity'
import { localizeInternalPath } from '@/lib/localized-path'
import type { Locale } from '@/lib/i18n'
import type { CardsBlock } from '@/lib/types'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { QuoteRow } from '@/components/ui/QuoteRow'

type Card = NonNullable<CardsBlock['cards']>[number]

/** « 4x4 SUV · 60 € / jour » → { name: « 4x4 SUV », price: « 60 € », unit: « / jour » } */
export function parseRateTitle(title?: string | null) {
  if (!title) return null
  const [name, rate] = title.split(/\s+[·•|–-]\s+/)
  if (!rate || !/\d/.test(rate)) return null
  const slash = rate.indexOf('/')
  return {
    name: name.trim(),
    price: (slash === -1 ? rate : rate.slice(0, slash)).trim(),
    unit: slash === -1 ? '' : rate.slice(slash).replace(/\s*\/\s*/, '/ ').trim(),
  }
}

/** Toutes les cartes affichent-elles un tarif (« … · 60 € / jour ») avec une photo ? */
export function isRateCards(cards?: Card[] | null) {
  return !!cards?.length && cards.every((card) => card.image && parseRateTitle(card.title))
}

/**
 * Tarifs des véhicules : grande carte photo (bouton flèche vers le devis) et petite carte
 * qui la chevauche, avec le prix par jour bien en vue.
 */
export function VehicleRateCards({ cards, locale }: { cards: Card[]; locale: Locale }) {
  return (
    <div className="mt-10 grid gap-x-10 gap-y-16 md:grid-cols-2">
      {cards.map((card, index) => {
        const rate = parseRateTitle(card.title)!
        const imageUrl = card.image ? getImageUrl(card.image, 1100, 85) : null
        const href = card.cta?.link ? localizeInternalPath(card.cta.link, locale) : null
        return (
          <article key={card._key || index} className="group">
            <div className="relative pb-14 pl-6 sm:pb-16 sm:pl-12">
              {/* Grande carte : la photo du véhicule */}
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border-4 border-white bg-cream shadow-[0_30px_60px_-30px_rgba(19,48,42,0.55)]">
                {imageUrl && (
                  <Image
                    src={imageUrl}
                    alt={card.image?.alt || rate.name}
                    fill
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                  />
                )}
                {href && (
                  <Link
                    href={href}
                    aria-label={`${card.cta?.label || ''} – ${rate.name}`}
                    className="absolute bottom-4 right-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink/70 text-white backdrop-blur-md transition hover:scale-110 hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {/* Petite carte : le prix par jour */}
              <div className="absolute bottom-0 left-0 w-[46%] min-w-[9.5rem] max-w-[13rem] rounded-[1.5rem] border-4 border-white bg-ink p-4 text-white shadow-[0_24px_50px_-24px_rgba(19,48,42,0.7)] transition-transform duration-500 group-hover:-translate-y-1 sm:p-5">
                {/* Grand gouvernail en médaillon sur le coin de la carte (21/12/2026) : la location avec chauffeur ; il tourne doucement au survol */}
                <span
                  aria-hidden="true"
                  className="absolute -right-5 -top-8 flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-accent text-white shadow-[0_12px_24px_-12px_rgba(19,48,42,0.7)] sm:-right-6 sm:-top-9 sm:h-[4.5rem] sm:w-[4.5rem]"
                >
                  <ShipWheel strokeWidth={1.6} className="h-9 w-9 transition-transform duration-700 ease-out group-hover:rotate-90 motion-reduce:transition-none sm:h-10 sm:w-10" />
                </span>
                <p className="pr-9 text-[0.62rem] font-semibold uppercase tracking-[0.24em] text-accent-light sm:pr-10">{rate.name}</p>
                <p className="mt-2 font-accent text-[clamp(2.2rem,5vw,3rem)] font-medium italic leading-none text-accent-light">{rate.price}</p>
                {rate.unit && <p className="mt-1 text-sm text-white/70">{rate.unit}</p>}
              </div>
            </div>

            {(card.description || (card.cta?.label && href)) && (
              <div className="mt-6 sm:pl-12 md:pl-0 lg:pl-12">
                {card.description && <p className="max-w-md leading-relaxed text-ink/70">{card.description}</p>}
                {card.cta?.label && href && (
                  // Règle d'or : WhatsApp me, Écrivez-moi, « Estimated price » collé au bouton (marges réduites sur tablette, sinon le bouton déborde)
                  <QuoteRow locale={locale} className="mt-4 [@media(max-width:1023px)]:[&>:last-child]:!px-4 [@media(max-width:369px)]:[&>:last-child]:!px-2 [@media(max-width:369px)]:[&>:last-child]:!text-xs [@media(max-width:369px)]:[&>:last-child>svg]:hidden" priceText={{ title: `${rate.name} · ${rate.price} ${rate.unit}`.trim() }}>
                    <Link href={href} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                      <LinkIcon href={href} label={card.cta.label} />
                      {card.cta.label}
                    </Link>
                  </QuoteRow>
                )}
              </div>
            )}
          </article>
        )
      })}
    </div>
  )
}
