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

/** Nombre pseudo-aléatoire stable (même rendu serveur et navigateur) à partir de la clé de la photo. */
function seeded(key: string, salt: number) {
  let hash = 2166136261 ^ salt
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
  return ((hash >>> 0) % 10000) / 10000
}

/** Inclinaison, décalage et superposition de chaque tirage photo (style collage). */
const TILTS: Record<string, number> = { none: 0, left: -3, right: 3, 'strong-left': -6, 'strong-right': 6 }

function scatter(key: string, overlap?: PuzzleItem['overlap'], tilt?: PuzzleItem['tilt']) {
  // Inclinaison choisie dans Studio, sinon tirée au hasard (-4,5° à +4,5°), stable pour chaque photo.
  const rotate = tilt && tilt !== 'auto' && tilt in TILTS ? TILTS[tilt] : (seeded(key, 1) - 0.5) * 9
  let x = Math.round((seeded(key, 2) - 0.5) * 26)
  let y = Math.round((seeded(key, 3) - 0.5) * 26)
  // Superposition choisie dans Studio : décalage plus marqué dans la direction voulue.
  if (overlap && overlap !== 'none') {
    if (overlap.endsWith('left')) x -= 22
    if (overlap.endsWith('right')) x += 22
    if (overlap.startsWith('top')) y -= 22
    if (overlap.startsWith('bottom')) y += 22
  }
  return { rotate, x, y, z: 1 + Math.floor(seeded(key, 4) * 3), tape: seeded(key, 5) < 0.4, tapeRotate: (seeded(key, 6) - 0.5) * 16 }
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
    <section className="overflow-hidden">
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
          <p className="mx-auto -mt-2 mb-8 max-w-3xl text-center text-base leading-7 text-ink/65 md:text-lg">
            {block.description}
          </p>
        )}

        <div className="relative z-0 grid grid-flow-dense grid-cols-2 gap-4 px-3 py-4 md:px-8 auto-rows-[150px] md:grid-cols-4 md:gap-6 md:auto-rows-[200px]">
          {visibleItems.map((item, index) => {
            const imageUrl = getImageUrl(
              item.image,
              pixelWidths[item.pixelation || 'none'],
              80,
            )
            const place = scatter(item._key, item.overlap, item.tilt)
            return (
              <motion.div
                key={item._key}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.6, delay: (index % 8) * 0.06, ease: 'easeOut' }}
                style={{ zIndex: place.z }}
                className={`group relative hover:!z-30 focus-within:!z-30 ${getItemClasses(
                  block.layout === 'manual'
                    ? item.size || 'small'
                    : automaticSizes[index % automaticSizes.length] || 'small',
                )}`}
              >
                {/* Tirage photo : cadre blanc, légère inclinaison et décalage ; se redresse au survol. */}
                <div
                  className="absolute inset-0 rounded-[0.35rem] bg-white p-1.5 shadow-[0_18px_35px_-18px_rgba(19,48,42,0.55)] ring-1 ring-ink/5 transition-[transform,box-shadow] duration-500 ease-out [transform:translate(calc(var(--x)*0.6),calc(var(--y)*0.6))_rotate(calc(var(--r)*0.7))] group-hover:shadow-[0_30px_60px_-20px_rgba(19,48,42,0.6)] group-hover:[transform:translate(0,0)_rotate(0deg)_scale(1.05)] md:p-2 md:[transform:translate(var(--x),var(--y))_rotate(var(--r))_scale(1.04)]"
                  style={{ ['--r' as string]: `${place.rotate.toFixed(2)}deg`, ['--x' as string]: `${place.x}px`, ['--y' as string]: `${place.y}px` }}
                >
                  {place.tape && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-2.5 left-1/2 z-[3] h-5 w-16 -translate-x-1/2 bg-accent-light/45 shadow-sm backdrop-blur-[1px]"
                      style={{ rotate: `${place.tapeRotate.toFixed(1)}deg` }}
                    />
                  )}
                  <div className="relative h-full w-full overflow-hidden rounded-[0.2rem] bg-cream">
                    {imageUrl && item.image ? (
                      <ImageFrame
                        className="h-full w-full"
                        // Tirage photo : angles droits à l'intérieur du cadre blanc.
                        presentation={{ ...item.image.presentation, radius: 'none' }}
                        style={{ backgroundColor: '#F6F1E9', borderRadius: '0.2rem', overflow: 'hidden' }}
                      >
                        <Image
                          src={imageUrl}
                          alt={item.image.alt || item.caption || 'Galerie'}
                          fill
                          sizes="(min-width: 768px) 50vw, 100vw"
                          unoptimized={Boolean(item.pixelation && item.pixelation !== 'none')}
                          className="transition-transform duration-700 ease-in-out group-hover:scale-[1.03]"
                          style={{
                            ...imageContentStyle(item.image.presentation),
                            // Affichage intégral : aucune partie de la photo n'est rognée.
                            objectFit: 'contain',
                            borderRadius: 0,
                            imageRendering: item.pixelation && item.pixelation !== 'none' ? 'pixelated' : undefined,
                          }}
                        />
                      </ImageFrame>
                    ) : (
                      <ImagePlaceholder locale={locale} />
                    )}
                    {item.overlay && item.overlay !== 'none' && (
                      <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${overlayClasses[item.overlay]}`} />
                    )}
                    {/* Légende : toujours visible sur mobile (pas de survol), au survol sur ordinateur. */}
                    <div className="pointer-events-none absolute inset-0 flex items-end bg-gradient-to-t from-black/65 via-black/10 to-transparent p-3 transition-opacity duration-300 md:p-4 md:opacity-0 md:group-hover:opacity-100">
                      {item.caption && (
                        <p className="text-sm font-medium text-white transition-transform duration-300 md:translate-y-3 md:text-base md:group-hover:translate-y-0">
                          {item.caption}
                        </p>
                      )}
                    </div>
                  </div>
                  {/* Ouvre le diaporama sur cette photo (clic ou toucher) */}
                  {item.image && slides.some((slide) => slide.key === item._key) && (
                    <button
                      type="button"
                      onClick={() => setOpenIndex(slides.findIndex((slide) => slide.key === item._key))}
                      aria-label={`${openLabel}${item.caption ? ` : ${item.caption}` : ''}`}
                      className="absolute inset-0 z-[2] cursor-zoom-in rounded-[0.35rem] focus:outline-none focus-visible:ring-4 focus-visible:ring-accent"
                    >
                      <span aria-hidden="true" className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow transition group-hover:opacity-100 md:h-9 md:w-9">
                        <Expand className="h-4 w-4" />
                      </span>
                    </button>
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
              className="btn-ink"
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
