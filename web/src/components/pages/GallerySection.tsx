import type { Locale } from '@/lib/i18n'
import type { GalleryBlock, PuzzleItem, SanityImage } from '@/lib/types'
import { PuzzleGallery } from './PuzzleGallery'

type Props = {
  block: GalleryBlock
  locale: Locale
}

/**
 * Case du collage choisie d'après la forme de la photo (jamais recadrée) : une photo en hauteur prend une case haute,
 * une panoramique une case large ; parmi les autres, une sur cinq est mise en grand.
 */
function pickSizes(images: SanityImage[]): NonNullable<PuzzleItem['size']>[] {
  let regular = 0
  return images.map((image) => {
    const { width, height } = image.asset?.metadata?.dimensions || {}
    const ratio = width && height ? width / height : 1.5
    if (ratio < 0.9) return 'tall'
    if (ratio >= 2) return 'wide'
    regular += 1
    return regular % 5 === 1 ? 'large' : 'small'
  })
}

/**
 * Galerie photos (ex. « Photos du circuit ») : même collage de tirages que « Madagascar en images » (29/12/2026),
 * avec légendes, diaporama plein écran et « Voir plus ».
 */
export function GallerySection({ block, locale }: Props) {
  const images = (block.images ?? []).filter((image) => image?.asset)
  const sizes = pickSizes(images)

  return (
    <PuzzleGallery
      locale={locale}
      block={{
        _type: 'puzzleGalleryBlock',
        title: block.title,
        titleFont: block.titleFont,
        titleWeight: block.titleWeight,
        titleColor: block.titleColor,
        titleSize: block.titleSize,
        settings: block.settings,
        layout: 'manual',
        items: images.map(({ _key, caption, asset, alt, presentation, crop, hotspot }, index) => ({
          _key: _key || `photo-${index}`,
          size: sizes[index],
          caption,
          // Seulement l'utile : le collage est rendu dans le navigateur, inutile d'y envoyer toutes les métadonnées
          image: { asset: { _id: asset?._id, url: asset?.url }, alt, presentation, crop, hotspot },
        })),
      }}
    />
  )
}
