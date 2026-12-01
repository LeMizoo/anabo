'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'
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
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const firstSetRef = useRef<HTMLUListElement | null>(null)
  const pausedRef = useRef(false)
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const animationRef = useRef({ start: () => {}, stop: () => {} })

  useEffect(() => {
    const viewport = viewportRef.current
    const firstSet = firstSetRef.current
    if (!viewport || !firstSet || items.length === 0) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frameId = 0
    let previousFrameTime = 0
    let isVisible = false

    const canAnimate = () =>
      !reducedMotion.matches &&
      isVisible &&
      !pausedRef.current &&
      document.visibilityState === 'visible' &&
      firstSet.getBoundingClientRect().width >= viewport.clientWidth

    const stop = () => {
      if (frameId) window.cancelAnimationFrame(frameId)
      frameId = 0
      previousFrameTime = 0
    }

    const animate = (time: number) => {
      frameId = 0
      if (!canAnimate()) return

      if (previousFrameTime) {
        const elapsed = Math.min(time - previousFrameTime, 50)
        const loopWidth = firstSet.getBoundingClientRect().width
        viewport.scrollLeft += (elapsed * 32) / 1000
        if (viewport.scrollLeft >= loopWidth) viewport.scrollLeft %= loopWidth
      }

      previousFrameTime = time
      frameId = window.requestAnimationFrame(animate)
    }

    const start = () => {
      if (!frameId && canAnimate()) {
        previousFrameTime = 0
        frameId = window.requestAnimationFrame(animate)
      }
    }
    const updateAnimation = () => {
      if (canAnimate()) start()
      else stop()
    }
    animationRef.current = { start, stop }
    const observer = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          isVisible = entry.isIntersecting
          updateAnimation()
        })
    if (observer) observer.observe(viewport)
    else {
      isVisible = true
      start()
    }
    const onMotionPreferenceChange = updateAnimation
    const onVisibilityChange = updateAnimation
    window.addEventListener('resize', updateAnimation)
    document.addEventListener('visibilitychange', onVisibilityChange)
    reducedMotion.addEventListener('change', onMotionPreferenceChange)

    return () => {
      stop()
      observer?.disconnect()
      window.removeEventListener('resize', updateAnimation)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      reducedMotion.removeEventListener('change', onMotionPreferenceChange)
      animationRef.current = { start: () => {}, stop: () => {} }
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    }
  }, [items.length])

  if (items.length === 0) return null

  const labels = sectionLabels[locale]
  const sectionId = `circuit-places-${circuitSlug}`
  const pause = () => {
    pausedRef.current = true
    animationRef.current.stop()
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
  }
  const resume = () => {
    pausedRef.current = false
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    animationRef.current.start()
  }
  const pauseAfterTouch = () => {
    pause()
    resumeTimerRef.current = setTimeout(resume, 2500)
  }

  const renderItems = (duplicate = false) =>
    items.map((item) => {
      const imageUrl = item.media.imageUrl.trim()

      return (
        <li key={`${duplicate ? 'duplicate-' : ''}${item.id}`} className="w-[min(84vw,21rem)] shrink-0">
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
    })

  return (
    <section className="container-custom mx-auto py-12 md:py-16" aria-labelledby={sectionId}>
      <div className="mb-7 max-w-3xl">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h2 id={sectionId} className="mt-3 text-[clamp(1.8rem,3.8vw,2.7rem)] font-light text-ink">
          {labels.title}
        </h2>
        <p className="mt-3 leading-7 text-ink/65">{labels.subtitle}</p>
      </div>

      <div
        ref={viewportRef}
        role="group"
        aria-label={labels.title}
        aria-live="off"
        tabIndex={0}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') pause()
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') resume()
        }}
        onPointerDown={(event) => {
          if (event.pointerType === 'touch') pause()
        }}
        onPointerUp={(event) => {
          if (event.pointerType === 'touch') pauseAfterTouch()
        }}
        onPointerCancel={(event) => {
          if (event.pointerType === 'touch') pauseAfterTouch()
        }}
        onFocusCapture={pause}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resume()
        }}
        className="route-scroll overflow-x-auto overscroll-x-contain pb-5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <div className="flex w-max">
          <ul ref={firstSetRef} className="flex shrink-0 gap-5 pr-5">
            {renderItems()}
          </ul>
          <ul aria-hidden="true" className="flex shrink-0 gap-5 pr-5">
            {renderItems(true)}
          </ul>
        </div>
      </div>
    </section>
  )
}
