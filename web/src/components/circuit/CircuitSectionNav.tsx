'use client'

import { useEffect, useRef, useState } from 'react'

type Item = { id: string; label: string }

/**
 * Puces de navigation collées sous l'en-tête : la section visible est mise en avant
 * (puce pleine), un clic fait défiler en douceur jusqu'à la section.
 */
export function CircuitSectionNav({ items, label }: { items: Item[]; label: string }) {
  const [active, setActive] = useState(items[0]?.id || '')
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

  // Garde la puce active visible dans la barre (sans faire défiler la page).
  useEffect(() => {
    const list = listRef.current
    const chip = list?.querySelector<HTMLElement>(`[data-chip="${active}"]`)
    if (!list || !chip) return
    const target = chip.offsetLeft - list.clientWidth / 2 + chip.clientWidth / 2
    list.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
  }, [active])

  if (items.length < 2) return null

  return (
    <nav aria-label={label} className="sticky top-16 z-40 border-y border-ink/5 bg-cream-light/90 backdrop-blur-md sm:top-20">
      <div className="container-custom flex items-center gap-4 py-3">
        <span className="eyebrow hidden shrink-0 !text-ink/45 lg:block">{label}</span>
        <div ref={listRef} className="route-scroll -mx-1 flex min-w-0 flex-1 gap-2 overflow-x-auto px-1 py-0.5">
          {items.map((item) => {
            const selected = item.id === active
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-chip={item.id}
                aria-current={selected ? 'true' : undefined}
                className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition-all duration-300 ${
                  selected
                    ? 'border-ink bg-ink text-white shadow-[0_8px_20px_-10px_rgba(19,48,42,0.8)]'
                    : 'border-ink/15 bg-white/70 text-ink/75 hover:border-accent hover:text-accent'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </div>
      </div>
    </nav>
  )
}
