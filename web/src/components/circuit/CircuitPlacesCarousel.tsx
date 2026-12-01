import Image from 'next/image'
import type { Locale } from '@/lib/i18n'
import { getCarouselItemsForCircuit, type CarouselCategory } from '@/lib/anabo-curated-content'
import { ImagePlaceholder } from '@/components/pages/ImagePlaceholder'

type Props = {
  circuitSlug: string
  locale: Locale
}

const sectionLabels: Record<Locale, { eyebrow: string; title: string; subtitle: string }> = {
  fr: {
    eyebrow: 'À découvrir',
    title: 'Parcs, réserves et bonnes adresses',
    subtitle: 'Quelques lieux, tables et hébergements à découvrir sur cet itinéraire.',
  },
  en: {
    eyebrow: 'Discover',
    title: 'Parks, reserves, places to stay and eat',
    subtitle: 'A few places to visit, stay and eat along this itinerary.',
  },
  it: {
    eyebrow: 'Da scoprire',
    title: 'Parchi, riserve, alloggi e ristoranti',
    subtitle: 'Alcuni luoghi, ristoranti e alloggi da scoprire lungo questo itinerario.',
  },
}

const categoryLabels: Record<Locale, Record<CarouselCategory, string>> = {
  fr: {
    national_park: 'Parc national',
    reserve: 'Réserve',
    hotel: 'Hébergement',
    restaurant: 'Restaurant',
  },
  en: {
    national_park: 'National park',
    reserve: 'Reserve',
    hotel: 'Accommodation',
    restaurant: 'Restaurant',
  },
  it: {
    national_park: 'Parco nazionale',
    reserve: 'Riserva',
    hotel: 'Alloggio',
    restaurant: 'Ristorante',
  },
}

export function CircuitPlacesCarousel({ circuitSlug, locale }: Props) {
  const items = getCarouselItemsForCircuit(circuitSlug)
  if (items.length === 0) return null

  const labels = sectionLabels[locale]
  const sectionId = `circuit-places-${circuitSlug}`

  return (
    <section className="container-custom mx-auto py-12 md:py-16" aria-labelledby={sectionId}>
      <div className="mb-7 max-w-3xl">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h2 id={sectionId} className="mt-3 text-[clamp(1.8rem,3.8vw,2.7rem)] font-light text-ink">
          {labels.title}
        </h2>
        <p className="mt-3 leading-7 text-ink/65">{labels.subtitle}</p>
      </div>

      <ul className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-5">
        {items.map((item) => {
          const imageUrl = item.media.imageUrl.trim()

          return (
            <li key={item.id} className="w-[min(84vw,21rem)] shrink-0 snap-start">
              <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
                <div className="relative aspect-[16/10] overflow-hidden bg-cream">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={item.media.alt[locale]}
                      fill
                      sizes="(max-width: 768px) 84vw, 21rem"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlaceholder locale={locale} variant="cover" className="absolute inset-0" />
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1">
                    {[item.category, ...(item.alsoCategories ?? [])].map((category) => (
                      <span
                        key={category}
                        className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink shadow-sm"
                      >
                        {categoryLabels[locale][category]}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-medium text-ink">{item.name[locale]}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink/70">{item.specialty[locale]}</p>
                  <p className="mt-4 text-sm font-semibold text-accent">{item.location.townOrArea}</p>
                  <p className="mt-1 text-xs text-ink/55">{item.location.region}</p>
                  {item.location.address?.[locale] && (
                    <p className="mt-2 text-xs leading-5 text-ink/55">{item.location.address[locale]}</p>
                  )}
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
