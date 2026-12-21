import Image from 'next/image'
import { getImageUrl } from '@/lib/sanity'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import type { Locale } from '@/lib/i18n'
import type { GalleryBlock } from '@/lib/types'
import { ImagePlaceholder } from './ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { masonryColumns } from '@/lib/columns'

type Props = {
  block: GalleryBlock
  locale: Locale
}

/**
 * Galerie en mosaïque : chaque photo garde ses proportions d'origine (aucun recadrage),
 * les colonnes s'équilibrent d'elles-mêmes. Légende sous la photo.
 */
export function GallerySection({ block, locale }: Props) {
  const images = (block.images ?? []).filter((image) => image?.asset)

  return (
    <section className="container-custom">
      <div className="mx-auto max-w-6xl">
        {block.title && (
          <h2
            className={`mb-8 text-center text-[#13302A] ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </h2>
        )}
        {images.length > 0 ? (
          <div className={`gap-4 ${masonryColumns(block.settings?.columns, 'columns-1 sm:columns-2 lg:columns-3')}`}>
            {images.map((image, index) => {
              const dims = image.asset?.metadata?.dimensions
              const width = dims?.width || 1200
              const height = dims?.height || 800
              const imageUrl = getImageUrl(image, 900, 85)
              if (!imageUrl) return null

              return (
                <figure
                  key={image._key || index}
                  className="reveal-up group mb-4 break-inside-avoid overflow-hidden rounded-[1.5rem] bg-white ring-1 ring-ink/5 transition-shadow duration-500 hover:shadow-[0_24px_50px_-30px_rgba(19,48,42,0.55)]"
                >
                  <div className="overflow-hidden">
                    <Image
                      src={imageUrl}
                      alt={image.alt || image.caption || ''}
                      width={width}
                      height={height}
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="h-auto w-full transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                    />
                  </div>
                  {image.caption && (
                    <figcaption className="flex items-start gap-2 px-4 py-3 text-sm leading-snug text-ink/75">
                      <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      {image.caption}
                    </figcaption>
                  )}
                </figure>
              )
            })}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <ImagePlaceholder key={index} locale={locale} className="aspect-[4/3] rounded-[1.5rem]" />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
