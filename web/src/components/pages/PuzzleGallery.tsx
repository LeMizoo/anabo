'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { getImageUrl } from '@/lib/sanity'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import type { Locale } from '@/lib/i18n'
import type { PuzzleGalleryBlock, PuzzleItem } from '@/lib/types'
import { ImageFrame, imageContentStyle } from './ImageFrame'
import { ImagePlaceholder } from './ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { Lightbox, type LightboxItem } from '@/components/ui/Lightbox'
import { Expand } from 'lucide-react'

type Props = {
  block: PuzzleGalleryBlock
  locale: Locale
}

const automaticSizes: PuzzleItem['size'][] = [
  'wide',
  'small',
  'tall',
  'small',
  'large',
  'wide',
  'small',
  'tall',
]

const initialVisibleCount = 12
const visibleCountIncrement = 12

const pixelWidths: Record<NonNullable<PuzzleItem['pixelation']>, number> = {
  none: 800,
  low: 48,
  medium: 24,
  high: 12,
}

const overlayClasses: Record<NonNullable<PuzzleItem['overlay']>, string> = {
  none: '',
  dark: 'bg-black/30',
  light: 'bg-white/30',
  accent: 'bg-[#D2540F]/30',
}

export function PuzzleGallery({ block, locale }: Props) {
  const [visibleCount, setVisibleCount] = useState(initialVisibleCount)
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const items: PuzzleItem[] = block.items?.length
    ? block.items
    : automaticSizes.slice(0, 6).map((size, index) => ({
        _key: `placeholder-${index}`,
        size,
      }))
  const visibleItems = items.slice(0, visibleCount)
  // Diaporama : toutes les photos de la galerie, même celles pas encore affichées.
  const slides: (LightboxItem & { key: string })[] = items.flatMap((item) => {
    const src = item.image ? getImageUrl(item.image, 1800, 85) : null
    return src ? [{ key: item._key, src, alt: item.image?.alt || item.caption || '', caption: item.caption }] : []
  })
  const openLabel = { fr: 'Agrandir la photo', en: 'Enlarge photo', it: 'Ingrandisci la foto' }[locale]
  const showMoreLabel = {
    fr: 'Afficher plus de photos',
    en: 'Show more photos',
    it: 'Mostra altre foto',
  }[locale]

  const getItemClasses = (size: NonNullable<PuzzleItem['size']>) => {
    switch (size) {
      // Pas de ratio fixe : la tuile occupe exactement sa case de grille
      // (sinon l'image déborde sur la ligne suivante et masque le bouton).
      case 'wide': return 'col-span-2 row-span-1'
      case 'tall': return 'col-span-1 row-span-2'
      case 'large': return 'col-span-2 row-span-2'
      default: return 'col-span-1 row-span-1'
    }
  }

  return (
    <section className="bg-white overflow-hidden">
      <div className="container-custom max-w-6xl mx-auto px-4">
        {block.title && (
          <motion.h2 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className={`text-center text-[#13302A] mb-6 ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title, locale)} />
          </motion.h2>
        )}

        {block.description && (
          <p className="mx-auto -mt-2 mb-8 max-w-3xl text-center text-base leading-7 text-slate-600 md:text-lg">
            {block.description}
          </p>
        )}

        <div className="relative z-0 grid grid-flow-dense grid-cols-2 md:grid-cols-4 gap-2 md:gap-3 auto-rows-[150px] md:auto-rows-[200px]">
          {visibleItems.map((item, index) => {
            const imageUrl = getImageUrl(
              item.image,
              pixelWidths[item.pixelation || 'none'],
              80,
            )
            return (
              <motion.div
                key={item._key}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: (index % 8) * 0.06 }}
                style={{
                  x: item.overlap?.endsWith('left') ? -16 : item.overlap?.endsWith('right') ? 16 : 0,
                  y: item.overlap?.startsWith('top') ? -16 : item.overlap?.startsWith('bottom') ? 16 : 0,
                  zIndex: item.overlap && item.overlap !== 'none' ? 1 : undefined,
                }}
                className={`relative group overflow-visible rounded-xl transition duration-300 hover:z-10 hover:scale-[1.03] hover:shadow-2xl hover:ring-4 hover:ring-[#13302A] focus-within:z-10 ${getItemClasses(
                  block.layout === 'manual'
                    ? item.size || 'small'
                    : automaticSizes[index % automaticSizes.length] || 'small',
                )}`}
              >
                <div className="absolute inset-0">
                  {imageUrl && item.image ? (
                    <ImageFrame
                      className="h-full w-full"
                      presentation={item.image.presentation}
                      // Bordure bleu marine et fond clair : l'image entière reste visible.
                      style={{ border: '2px solid #13302A', backgroundColor: '#F6F1E9' }}
                    >
                      <Image
                        src={imageUrl}
                        alt={item.image.alt || item.caption || 'Galerie'}
                        fill
                        sizes="(min-width: 768px) 50vw, 100vw"
                        unoptimized={Boolean(item.pixelation && item.pixelation !== 'none')}
                        className="transition-transform duration-700 ease-in-out group-hover:scale-105"
                        style={{
                          ...imageContentStyle(item.image.presentation),
                          // Affichage intégral : aucune partie de la photo n'est rognée.
                          objectFit: 'contain',
                          imageRendering: item.pixelation && item.pixelation !== 'none' ? 'pixelated' : undefined,
                        }}
                      />
                    </ImageFrame>
                  ) : (
                    <ImagePlaceholder locale={locale} />
                  )}
                </div>
                {item.overlay && item.overlay !== 'none' && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-xl ${overlayClasses[item.overlay]}`}
                  />
                )}
                {/* Ouvre le diaporama sur cette photo (clic ou toucher) */}
                {item.image && slides.some((slide) => slide.key === item._key) && (
                  <button
                    type="button"
                    onClick={() => setOpenIndex(slides.findIndex((slide) => slide.key === item._key))}
                    aria-label={`${openLabel}${item.caption ? ` : ${item.caption}` : ''}`}
                    className="absolute inset-0 z-[2] cursor-zoom-in rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-accent"
                  >
                    <span aria-hidden="true" className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-ink opacity-0 shadow transition group-hover:opacity-100 md:h-9 md:w-9">
                      <Expand className="h-4 w-4" />
                    </span>
                  </button>
                )}
                {/* Légende : toujours visible sur mobile (pas de survol), au survol sur ordinateur. */}
                <div className="pointer-events-none absolute inset-0 flex items-end rounded-xl bg-gradient-to-t from-black/65 via-black/10 to-transparent p-3 transition-opacity duration-300 md:bg-black/40 md:bg-none md:p-4 md:opacity-0 md:group-hover:opacity-100">
                  {item.caption && (
                    <p className="text-sm font-medium text-white transition-transform duration-300 md:translate-y-4 md:text-base md:group-hover:translate-y-0">
                      {item.caption}
                    </p>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>

        {visibleCount < items.length && (
          <div className="relative z-20 mt-12 flex justify-center pb-2">
            <button
              type="button"
              onClick={() =>
                setVisibleCount((count) =>
                  Math.min(count + visibleCountIncrement, items.length),
                )
              }
              className="rounded-full bg-[#13302A] px-6 py-3 font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#1E4A3F] hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#13302A] focus-visible:ring-offset-2"
            >
              {showMoreLabel}
            </button>
          </div>
        )}
      </div>
      {openIndex !== null && slides.length > 0 && (
        <Lightbox items={slides} index={openIndex} onIndexAction={setOpenIndex} onCloseAction={() => setOpenIndex(null)} locale={locale} />
      )}
    </section>
  )
}
