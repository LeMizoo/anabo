'use client'

import Image from 'next/image'
import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { Locale } from '@/lib/i18n'
import type { DiscoverVideo } from '@/lib/types'
import { getCarouselItemsForCircuit, type CarouselCategory } from '@/lib/anabo-curated-content'
import { ImagePlaceholder } from '@/components/pages/ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  circuitSlug: string
  locale: Locale
  videos?: DiscoverVideo[]
}

type VideoCard = {
  id: string
  title: string
  description?: string
  url: string
  posterUrl?: string
}

const localVideos: Record<Locale, VideoCard[]> = {
  fr: [
    { id: 'valahara', title: 'Valahara en vidéo', description: 'Découvrez Valahara à travers cette vidéo.', url: '/videos/valahara.mp4' },
    { id: 'rn7', title: 'Le Sud et la RN7', description: 'Un aperçu vidéo du voyage sur la RN7.', url: '/videos/rn7.mp4' },
  ],
  en: [
    { id: 'valahara', title: 'Valahara on video', description: 'Discover Valahara in this video.', url: '/videos/valahara.mp4' },
    { id: 'rn7', title: 'The South and the RN7', description: 'A video glimpse of the journey along the RN7.', url: '/videos/rn7.mp4' },
  ],
  it: [
    { id: 'valahara', title: 'Valahara in video', description: 'Scoprite Valahara attraverso questo video.', url: '/videos/valahara.mp4' },
    { id: 'rn7', title: 'Il Sud e la RN7', description: 'Uno scorcio video del viaggio lungo la RN7.', url: '/videos/rn7.mp4' },
  ],
}

const sectionLabels: Record<Locale, { eyebrow: string; title: string; subtitle: string; videosTitle: string }> = {
  fr: {
    eyebrow: 'À découvrir',
    title: 'Parcs, réserves et bonnes adresses',
    subtitle: 'Quelques lieux, tables et hébergements à découvrir sur cet itinéraire.',
    videosTitle: 'Vidéos à découvrir',
  },
  en: {
    eyebrow: 'Discover',
    title: 'Parks, reserves, places to stay and eat',
    subtitle: 'A few places to visit, stay and eat along this itinerary.',
    videosTitle: 'Videos to discover',
  },
  it: {
    eyebrow: 'Da scoprire',
    title: 'Parchi, riserve, alloggi e ristoranti',
    subtitle: 'Alcuni luoghi, ristoranti e alloggi da scoprire lungo questo itinerario.',
    videosTitle: 'Video da scoprire',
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

export function CircuitPlacesCarousel({ circuitSlug, locale, videos = [] }: Props) {
  const items = getCarouselItemsForCircuit(circuitSlug)
  const videoCards: VideoCard[] = [
    ...localVideos[locale],
    ...videos.flatMap((video) => {
      const url = video.video?.asset?.url
      if (!url) return []

      const title =
        video.title?.[locale] ||
        video.title?.fr ||
        { fr: 'Vidéo à découvrir', en: 'Video to discover', it: 'Video da scoprire' }[locale]

      return [{
        id: video._key || url,
        title,
        description: video.description?.[locale] || video.description?.fr,
        url,
        posterUrl: video.poster?.asset?.url,
      }]
    }),
  ]
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const firstSetRef = useRef<HTMLUListElement | null>(null)
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [copiesPerSet, setCopiesPerSet] = useState(1)
  const [loopReady, setLoopReady] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const viewport = viewportRef.current
    const firstSet = firstSetRef.current
    if (!viewport || !firstSet || items.length === 0) return

    const updateCopies = () => {
      const setWidth = firstSet.getBoundingClientRect().width
      if (setWidth <= 0) return

      const requiredCopies = Math.max(1, Math.ceil(viewport.clientWidth / setWidth))
      setCopiesPerSet((current) => current === requiredCopies ? current : requiredCopies)
      setLoopReady(true)
    }

    updateCopies()
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateCopies)
      observer.observe(viewport)
      observer.observe(firstSet)
      return () => {
        observer.disconnect()
        if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
      }
    }

    window.addEventListener('resize', updateCopies)
    return () => {
      window.removeEventListener('resize', updateCopies)
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
    }
  }, [items.length])

  if (items.length === 0 && videoCards.length === 0) return null

  const labels = sectionLabels[locale]
  const sectionId = `circuit-places-${circuitSlug}`
  const pause = () => {
    setPaused(true)
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
  }
  const resume = () => {
    setPaused(false)
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current)
  }
  const pauseAfterTouch = () => {
    pause()
    resumeTimerRef.current = setTimeout(resume, 2500)
  }

  const renderItems = (copyIndex: number) =>
    items.map((item) => {
      const imageUrl = item.media.imageUrl.trim()

      return (
        <li key={`${copyIndex}-${item.id}`} className="w-[min(84vw,21rem)] shrink-0">
          <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm">
            <div className="relative aspect-[16/10] overflow-hidden bg-cream">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={item.media.alt[locale]}
                  fill
                  sizes="(max-width: 768px) 84vw, 21rem"
                  unoptimized={!imageUrl.startsWith('/')}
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
              <p className="mt-1 text-xs text-ink/70">{item.location.region}</p>
              {item.location.address?.[locale] && (
                <p className="mt-2 text-xs leading-5 text-ink/70">{item.location.address[locale]}</p>
              )}
            </div>
          </article>
        </li>
      )
    })

  const renderSet = (duplicate = false) => (
    <div className="circuit-places-marquee__set">
      {Array.from({ length: copiesPerSet }, (_, copyIndex) => (
        <ul
          key={copyIndex}
          ref={!duplicate && copyIndex === 0 ? firstSetRef : undefined}
          aria-hidden={duplicate || copyIndex > 0}
          className="flex shrink-0 gap-5 pr-5"
        >
          {renderItems(copyIndex)}
        </ul>
      ))}
    </div>
  )

  const trackStyle = {
    '--circuit-marquee-duration': `${Math.max(30, items.length * 8)}s`,
  } as CSSProperties

  return (
    <section className="container-custom mx-auto py-12 md:py-16" aria-labelledby={sectionId}>
      <div className="mb-7 max-w-3xl">
        <p className="eyebrow">{labels.eyebrow}</p>
        <h2 id={sectionId} className="mt-3 text-[clamp(1.9rem,4.4vw,3.4rem)] font-light text-ink">
          <AccentTitle text={labels.title} />
        </h2>
        <p className="mt-3 leading-7 text-ink/70">{labels.subtitle}</p>
      </div>

      {items.length > 0 && (
        <div
          ref={viewportRef}
          role="group"
          aria-label={labels.title}
          aria-live="off"
          tabIndex={0}
          data-paused={paused}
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
          className="circuit-places-marquee touch-pan-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <div
            className="circuit-places-marquee__track"
            data-ready={loopReady}
            style={trackStyle}
          >
            {renderSet()}
            {renderSet(true)}
          </div>
        </div>
      )}
      {videoCards.length > 0 && (
        <div className="mt-12">
          <h3 className="font-caflisch text-2xl font-normal text-[#13302A] md:text-3xl">
            <AccentTitle text={labels.videosTitle} />
          </h3>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {videoCards.map((video) => (
              <article
                key={video.id}
                className="overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-sm"
              >
                <video
                  src={video.url}
                  poster={video.posterUrl}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={video.title}
                  className="aspect-video w-full bg-black object-contain"
                />
                <div className="p-5">
                  <h4 className="text-lg font-medium text-ink">{video.title}</h4>
                  {video.description && (
                    <p className="mt-2 text-sm leading-6 text-ink/70">{video.description}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
