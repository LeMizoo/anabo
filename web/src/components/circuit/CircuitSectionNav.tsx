'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type Item = { id: string; label: string }

/**
 * Puces de navigation collées sous l'en-tête : la section visible est mise en avant
 * (puce pleine numérotée), un clic fait défiler en douceur jusqu'à la section.
 * Flèches et fondus sur les bords quand toutes les puces ne tiennent pas sur la ligne.
 */
export function CircuitSectionNav({ items, label }: { items: Item[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id || '')
  const [edges, setEdges] = useState({ start: false, end: false })
  const listRef = useRef<HTMLDivElement | null>(null)
  const ids = items.map((item) => item.id).join('|')

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => !!el)
    if (sections.length === 0) return

    const onScroll = () => {
      const line = window.innerHeight * 0.35
      let current = sections[0].id
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= line) current = section.id
      }
      setActive((previous) => (previous === current ? previous : current))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids])

  // Bords : afficher flèches et fondus seulement s'il reste des puces cachées de ce côté.
  const updateEdges = useCallback(() => {
    const list = listRef.current
    if (!list) return
    const start = list.scrollLeft > 4
    const end = list.scrollLeft + list.clientWidth < list.scrollWidth - 4
    setEdges((previous) => (previous.start === start && previous.end === end ? previous : { start, end }))
  }, [])

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    updateEdges()
    list.addEventListener('scroll', updateEdges, { passive: true })
    window.addEventListener('resize', updateEdges)
    return () => {
      list.removeEventListener('scroll', updateEdges)
      window.removeEventListener('resize', updateEdges)
    }
  }, [updateEdges, ids])

  // Garde la puce active visible dans la barre (sans faire défiler la page).
  useEffect(() => {
    const list = listRef.current
    const chip = list?.querySelector<HTMLElement>(`[data-chip="${active}"]`)
    if (!list || !chip) return
    const target = chip.offsetLeft - list.clientWidth / 2 + chip.clientWidth / 2
    list.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }, [active])

  const scrollBy = (direction: 1 | -1) => {
    const list = listRef.current
    if (list) list.scrollBy({ left: direction * list.clientWidth * 0.7, behavior: 'smooth' })
  }

  if (items.length < 2) return null

  const activeIndex = Math.max(0, items.findIndex((item) => item.id === active))
  const mask = `linear-gradient(to right, ${edges.start ? 'transparent, #000 2.5rem' : '#000, #000'}, ${edges.end ? '#000 calc(100% - 2.5rem), transparent' : '#000, #000'})`

  return (
    <nav aria-label={label} className="border-y border-ink/5 bg-cream-light/90 backdrop-blur-md">
      <div className="container-custom flex items-center gap-3 py-3">
        <span className="hidden shrink-0 items-baseline gap-2 lg:flex">
          <span className="eyebrow !text-ink/45">{label}</span>
          <span className="font-accent text-sm italic text-accent" aria-hidden="true">
            {String(activeIndex + 1).padStart(2, '0')}/{String(items.length).padStart(2, '0')}
          </span>
        </span>
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          aria-hidden={!edges.start}
          tabIndex={-1}
          className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white text-ink/70 transition hover:border-accent hover:text-accent sm:flex ${edges.start ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div
          ref={listRef}
          className="route-scroll -mx-1 flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto scroll-smooth px-1 py-1"
          style={{ maskImage: mask, WebkitMaskImage: mask }}
        >
          {items.map((item, index) => {
            const selected = item.id === active
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-chip={item.id}
                aria-current={selected ? 'true' : undefined}
                className={`group inline-flex shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full border py-1.5 pl-1.5 pr-4 text-sm transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  selected
                    ? 'border-ink bg-ink text-white'
                    : 'border-ink/12 bg-white/80 text-ink/75 hover:-translate-y-0.5 hover:border-accent/60 hover:text-ink'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[0.7rem] font-semibold tabular-nums transition-colors ${
                    selected ? 'bg-accent text-white' : 'bg-cream text-ink/55 group-hover:bg-accent/15 group-hover:text-accent'
                  }`}
                >
                  {String(index + 1).padStart(2, '0')}
                </span>
                {item.label}
              </a>
            )
          })}
        </div>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          aria-hidden={!edges.end}
          tabIndex={-1}
          className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 bg-white text-ink/70 transition hover:border-accent hover:text-accent sm:flex ${edges.end ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  )
}
