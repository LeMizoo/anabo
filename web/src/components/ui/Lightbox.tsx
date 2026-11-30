'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'

export type LightboxItem = { src: string; alt: string; caption?: string }

type Props = {
  items: LightboxItem[]
  index: number
  onIndexAction: (index: number) => void
  onCloseAction: () => void
  locale: 'fr' | 'en' | 'it'
}

const LABELS = {
  fr: { close: 'Fermer le diaporama', prev: 'Photo précédente', next: 'Photo suivante', play: 'Lancer le diaporama', pause: 'Mettre en pause', dialog: 'Diaporama' },
  en: { close: 'Close slideshow', prev: 'Previous photo', next: 'Next photo', play: 'Play slideshow', pause: 'Pause', dialog: 'Slideshow' },
  it: { close: 'Chiudi la presentazione', prev: 'Foto precedente', next: 'Foto successiva', play: 'Avvia la presentazione', pause: 'Pausa', dialog: 'Presentazione' },
}
const DELAY = 4500

/**
 * Diaporama plein écran : flèches, clavier (← → Échap, espace), glissement du doigt,
 * lecture automatique avec barre de progression. La photo n'est jamais recadrée.
 */
export function Lightbox({ items, index, onIndexAction, onCloseAction, locale }: Props) {
  const t = LABELS[locale]
  const [playing, setPlaying] = useState(false)
  const closeRef = useRef<HTMLButtonElement | null>(null)
  const touchX = useRef<number | null>(null)
  const count = items.length
  const item = items[index]

  const go = useCallback((delta: number) => onIndexAction((index + delta + count) % count), [index, count, onIndexAction])

  // Clavier, défilement de la page bloqué, focus rendu à la fermeture.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previousFocus?.focus?.()
    }
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseAction()
      else if (event.key === 'ArrowRight') go(1)
      else if (event.key === 'ArrowLeft') go(-1)
      else if (event.key === ' ') { event.preventDefault(); setPlaying((p) => !p) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [go, onCloseAction])

  // Lecture automatique
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => go(1), DELAY)
    return () => window.clearTimeout(timer)
  }, [playing, index, go])

  if (!item) return null
  const next = items[(index + 1) % count]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.dialog}
      className="fixed inset-0 z-[130] flex flex-col bg-[#0B1F1A] text-white"
      onTouchStart={(event) => { touchX.current = event.touches[0]?.clientX ?? null }}
      onTouchEnd={(event) => {
        if (touchX.current === null) return
        const delta = (event.changedTouches[0]?.clientX ?? touchX.current) - touchX.current
        if (Math.abs(delta) > 45) { setPlaying(false); go(delta < 0 ? 1 : -1) }
        touchX.current = null
      }}
    >
      {/* Barre du haut : compteur, lecture, fermeture */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <p className="text-sm tabular-nums text-white/70" aria-live="polite">
          {index + 1} / {count}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? t.pause : t.play}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={onCloseAction}
            aria-label={t.close}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      {playing && (
        <div className="h-0.5 w-full bg-white/10">
          <div key={index} className="lightbox-progress h-full bg-accent" style={{ animationDuration: `${DELAY}ms` }} />
        </div>
      )}

      {/* Photo */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16" onClick={(event) => { if (event.target === event.currentTarget) onCloseAction() }}>
        <div key={item.src} className="lightbox-fade relative h-full w-full">
          <Image src={item.src} alt={item.alt} fill sizes="100vw" className="object-contain" priority />
        </div>
        {/* Préchargement de la suivante */}
        {next && next.src !== item.src && (
          <div className="hidden" aria-hidden="true"><Image src={next.src} alt="" width={16} height={16} /></div>
        )}
        <button
          type="button"
          onClick={() => { setPlaying(false); go(-1) }}
          aria-label={t.prev}
          className="absolute left-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 transition hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:left-4 sm:h-12 sm:w-12"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={() => { setPlaying(false); go(1) }}
          aria-label={t.next}
          className="absolute right-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 transition hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-white sm:right-4 sm:h-12 sm:w-12"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>

      {/* Légende */}
      <div className="min-h-[4.5rem] px-6 py-4 text-center">
        {item.caption && <p className="mx-auto max-w-2xl text-base text-white/90 sm:text-lg">{item.caption}</p>}
      </div>
    </div>
  )
}
