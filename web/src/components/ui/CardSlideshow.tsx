'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type SlideImage = { url: string; alt: string }

type Props = {
  images: SlideImage[]
  sizes: string
  /** Secondes par photo */
  interval?: number
  showArrows?: boolean
  showDots?: boolean
  labels?: { previous: string; next: string; goTo: string }
}

/**
 * Diaporama d’une carte de circuit : fondu enchaîné en boucle, pause au survol,
 * glissement du doigt sur mobile, flèches et points affichables ou non (réglage Studio).
 * Sans animation si le visiteur préfère réduire les mouvements.
 */
export function CardSlideshow({ images, sizes, interval = 4, showArrows = false, showDots = true, labels }: Props) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const touchX = useRef<number | null>(null)
  const count = images.length

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(query.matches)
  }, [])

  useEffect(() => {
    if (paused || reduced || count < 2) return
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % count), Math.max(2, interval) * 1000)
    return () => window.clearInterval(timer)
  }, [paused, reduced, count, interval])

  const go = useCallback((step: number) => setIndex((value) => (value + step + count) % count), [count])
  // Les commandes sont dans le lien de la carte : on évite d’ouvrir la page en cliquant dessus.
  const control = (action: () => void) => (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    action()
  }
  const onTouchStart = (event: TouchEvent) => { touchX.current = event.touches[0]?.clientX ?? null }
  const onTouchEnd = (event: TouchEvent) => {
    if (touchX.current === null) return
    const delta = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
    touchX.current = null
    if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1)
  }

  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {images.map((image, i) => (
        <Image
          key={image.url}
          src={image.url}
          alt={i === index ? image.alt : ''}
          aria-hidden={i === index ? undefined : true}
          fill
          sizes={sizes}
          loading={i === 0 ? undefined : 'lazy'}
          className={`object-cover transition-[opacity,transform] duration-[1200ms] ease-out group-hover:scale-[1.04] ${i === index ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      {showArrows && count > 1 && (
        <>
          <button type="button" onClick={control(() => go(-1))} aria-label={labels?.previous || 'Previous'} className="absolute left-3 top-1/2 z-[3] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow transition hover:bg-white">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button type="button" onClick={control(() => go(1))} aria-label={labels?.next || 'Next'} className="absolute right-3 top-1/2 z-[3] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-ink shadow transition hover:bg-white">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </>
      )}
      {showDots && count > 1 && (
        <div className="absolute inset-x-0 bottom-0.5 z-[3] flex justify-center gap-0">
          {images.map((image, i) => (
            <button
              key={image.url}
              type="button"
              onClick={control(() => setIndex(i))}
              aria-label={`${labels?.goTo || 'Photo'} ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className="group flex h-6 min-w-6 items-center justify-center"
            >
              {/* Zone tactile de 24 px, point visuel discret */}
              <span aria-hidden="true" className={`block h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-white' : 'w-1.5 bg-white/55 group-hover:bg-white/80'}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
