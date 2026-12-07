'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

/** Interrupteur « Simple / Avancé » de l'Admin (cookie mémorisé un an sur l'appareil). */
export function AdminModeToggle({ mode }: { mode: 'simple' | 'avance' }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const choose = (value: 'simple' | 'avance') => {
    if (value === mode) return
    document.cookie = `anabo-admin-mode=${value}; path=/admin; max-age=31536000; samesite=lax`
    startTransition(() => router.refresh())
  }
  const button = (value: 'simple' | 'avance', label: string) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-pressed={mode === value}
      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${mode === value ? 'bg-white text-ink shadow' : 'text-white/70 hover:text-white'}`}
    >
      {label}
    </button>
  )
  return (
    <div className={`px-4 ${pending ? 'opacity-60' : ''}`}>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/50">Affichage</p>
      <div role="group" aria-label="Mode d’affichage de l’Admin" className="flex gap-1 rounded-lg bg-white/10 p-1">
        {button('simple', 'Simple')}
        {button('avance', 'Avancé')}
      </div>
    </div>
  )
}
