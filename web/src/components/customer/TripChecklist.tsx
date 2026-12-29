'use client'

import { useEffect, useState } from 'react'
import { useCopy } from '@/lib/use-copy'

const ITEMS = ['passport', 'insurance', 'health', 'money', 'clothes', 'rain', 'sun', 'light', 'medicine', 'photos'] as const
const KEY = 'anabo-trip-checklist'

/** « Ma valise et mes papiers » : cases cochées gardées seulement sur cet appareil (aucune information personnelle). */
export function TripChecklist() {
  const copy = useCopy('tripCompanion')
  const [done, setDone] = useState<string[]>([])
  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(KEY) || '[]')
      if (Array.isArray(saved)) setDone(saved.filter((x): x is string => ITEMS.includes(x)))
    } catch {
      // Stockage refusé ou illisible : la liste marche quand même, sans mémoire
    }
  }, [])
  const toggle = (item: string) => {
    const next = done.includes(item) ? done.filter((x) => x !== item) : [...done, item]
    setDone(next)
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      // idem
    }
  }
  return (
    <details className="group rounded-2xl border border-ink/10 bg-white p-5" data-testid="trip-checklist">
      <summary className="flex cursor-pointer items-center justify-between gap-3 font-semibold text-ink">
        {copy.checklistTitle}
        <span className="shrink-0 rounded-full bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent">{done.length} / {ITEMS.length}</span>
      </summary>
      <ul className="mt-4 grid gap-1 sm:grid-cols-2">
        {ITEMS.map((item) => (
          <li key={item}>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg px-2 py-2 text-sm leading-6 text-ink/80 hover:bg-cream">
              <input type="checkbox" checked={done.includes(item)} onChange={() => toggle(item)} className="mt-0.5 h-5 w-5 shrink-0 accent-accent" />
              <span className={done.includes(item) ? 'text-ink/60 line-through' : ''}>{copy[`check_${item}`]}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-5 text-ink/70">{copy.checklistNote}</p>
    </details>
  )
}
