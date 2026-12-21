import Image from 'next/image'
import Link from 'next/link'
import type { CardsBlock } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { getImageUrl } from '@/lib/sanity'
import { circuitSeasonBadge, isKnownCircuitSlug } from '@/lib/circuit-seasons'
import { getCatalog, type Catalog } from '@/lib/content'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import { localizeInternalPath } from '@/lib/localized-path'
import { ImageFrame, imageContentStyle } from './ImageFrame'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { VehicleRateCards, isRateCards } from './VehicleRateCards'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { TripCard } from '@/components/ui/TripCard'

type Props = {
  block: CardsBlock
  locale: Locale
  globalHeadingFont?: string
  globalHeadingWeight?: string
}

const columnClasses = {
  '2': 'md:grid-cols-2',
  '3': 'md:grid-cols-2 lg:grid-cols-3',
  '4': 'md:grid-cols-2 lg:grid-cols-4',
}

const cardStyleClasses = {
  simple: '',
  bordered: 'border border-ink/10 dark:border-gray-700',
  shadow: 'shadow-[0_1px_2px_rgba(19,48,42,0.06)] ring-1 ring-ink/5',
}

const backgroundClasses = {
  white: 'bg-white dark:bg-gray-900',
  cream: 'bg-[#F6F1E9] dark:bg-gray-800',
  navy: 'bg-[#13302A] text-white',
}

const alignmentClasses = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-end text-right',
}

export async function CardsSection({
  block,
  locale,
  globalHeadingFont,
  globalHeadingWeight,
}: Props) {
  const catalog = await getCatalog()
  // Réglages de la section > Nombre de colonnes l'emporte sur l'ancien champ du bloc.
  const columns = columnClasses[block.settings?.columns && block.settings.columns !== '1' ? block.settings.columns : block.columns || '3']
  const cardStyle = cardStyleClasses[block.cardStyle || 'shadow']
  const background = backgroundClasses[block.backgroundColor || 'white']
  const alignment = alignmentClasses[block.textAlignment || 'left']
  const reverseImage = block.imagePosition === 'bottom'
  const descriptionColor =
    block.backgroundColor === 'navy'
      ? 'text-white/85'
      : 'text-gray-700 dark:text-gray-300'

  const sectionTitleFont = headingFont(
    block.titleFont || globalHeadingFont,
    block.title,
    { fallback: 'font-caflisch' },
  )

  return (
    <section className="container-custom">
      {block.title && (
        <h2
          className={`mb-4 text-center ${titleSizeClass(block.titleSize)} ${sectionTitleFont} ${
            block.titleWeight || globalHeadingWeight || 'font-normal'
          }`}
          style={{ color: brandTextColor(block.titleColor) }}
        >
          <AccentTitle text={titleCase(block.title, locale)} />
        </h2>
      )}
      {block.description && (
        <p className="mx-auto mb-8 max-w-3xl text-center leading-relaxed text-gray-700 dark:text-gray-300">
          {block.description}
        </p>
      )}
      {block.cards && isRateCards(block.cards) ? (
        <VehicleRateCards cards={block.cards} locale={locale} />
      ) : block.cards?.length && block.cards.every((card) => card.image && card.title && card.cta?.link) ? (
        // Cartes avec photo et lien : format « voyage » de la charte (titre sur la photo).
        <div className={`grid grid-cols-1 gap-x-8 gap-y-12 ${columns}`}>
          {block.cards.map((card, index) => (
            <TripCard
              key={card._key || index}
              href={localizeInternalPath(card.cta!.link!, locale)}
              external={/^https?:\/\//.test(card.cta!.link!)}
              title={titleCase(card.title!, locale)}
              imageUrl={card.image ? getImageUrl(card.image, 900, 85) : null}
              imageAlt={card.image?.alt || card.title}
              summary={card.description}
              actionLabel={card.cta?.label || card.title!}
              index={block.cards!.length > 1 ? index : undefined}
              seasonBadge={circuitSlugFromLink(catalog, card.cta!.link!) ? circuitSeasonBadge(catalog, circuitSlugFromLink(catalog, card.cta!.link!)!, locale) : null}
            />
          ))}
        </div>
      ) : block.cards?.length ? (
        <div className={`grid grid-cols-1 gap-6 ${columns}`}>
          {block.cards.map((card, index) => {
            const imageUrl = card.image
              ? getImageUrl(card.image, 700, 85)
              : null
            const cardTitleColor =
              card.titleColor ||
              (block.backgroundColor === 'navy' ? 'white' : undefined)

            return (
              <article
                key={card._key || index}
                className={`group flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(19,48,42,0.45)] ${cardStyle} ${background}`}
              >
                {card.image && (
                  <div
                    className={`px-4 pt-4 ${
                      reverseImage ? 'order-2 pb-4 pt-0' : ''
                    }`}
                  >
                    <ImageFrame
                      className="relative aspect-[4/3] w-full"
                      presentation={card.image.presentation}
                    >
                      {imageUrl && (
                        <Image
                          src={imageUrl}
                          alt={card.image.alt || card.title || ''}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="transition-transform duration-500 group-hover:scale-105"
                          style={imageContentStyle(card.image.presentation)}
                        />
                      )}
                    </ImageFrame>
                  </div>
                )}
                <div
                  className={`flex flex-1 flex-col p-5 ${alignment} ${
                    reverseImage ? 'order-1' : ''
                  }`}
                >
                  {card.title && (
                    <h3
                      className={`mb-3 w-full ${titleSizeClass(card.titleSize || 'h3')} ${
                        headingFont(card.titleFont, card.title)
                      } ${card.titleWeight || 'font-normal'}`}
                      style={{ color: brandTextColor(cardTitleColor) }}
                    >
                      {titleCase(card.title, locale)}
                    </h3>
                  )}
                  {card.description && (
                    <p className={`w-full flex-1 leading-relaxed ${descriptionColor}`}>
                      {card.description}
                    </p>
                  )}
                  {card.cta?.label && card.cta.link && (
                    <Link
                      href={localizeInternalPath(card.cta.link, locale)}
                      className={`mt-6 self-start !px-5 !py-2.5 ${block.backgroundColor === 'navy' ? 'btn-accent' : 'btn-ink'}`}
                    >
                      <LinkIcon href={card.cta.link} label={card.cta.label} />
                      {card.cta.label}
                    </Link>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

/** Slug du circuit visé par le lien d'une carte (« /baobab-et-tsingy », « /fr/baobab-et-tsingy »), sinon null. */
function circuitSlugFromLink(catalog: Catalog, link: string): string | null {
  if (/^https?:\/\//.test(link)) return null
  const slug = link.split(/[?#]/)[0].split('/').filter(Boolean).pop() || ''
  return isKnownCircuitSlug(catalog, slug) ? slug : null
}
