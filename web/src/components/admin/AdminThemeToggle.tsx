'use client'

import { useEffect, useState } from 'react'
import { ADMIN_THEME_KEY, applyAdminTheme, type AdminTheme } from '@/lib/admin-theme'

/** Interrupteur « Clair / Sombre / Auto » de l'Admin (mémorisé sur l'appareil). */
export function AdminThemeToggle({ lang = 'fr' }: { lang?: 'fr' | 'en' }) {
  const en = lang === 'en'
  const [theme, setTheme] = useState<AdminTheme>('clair')

  useEffect(() => {
    const saved = (localStorage.getItem(ADMIN_THEME_KEY) as AdminTheme | null) || 'clair'
    setTheme(saved)
  }, [])

  // Mode Auto : suit le réglage de l'appareil, y compris quand il change (soir/matin)
  useEffect(() => {
    applyAdminTheme(theme)
    if (theme !== 'auto') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyAdminTheme('auto')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  const choose = (value: AdminTheme) => {
    setTheme(value)
    try {
      localStorage.setItem(ADMIN_THEME_KEY, value)
    } catch {}
  }
  const button = (value: AdminTheme, label: string) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-pressed={theme === value}
      className={`flex-1 rounded-md px-2 py-1.5 text-xs font-semibold transition ${theme === value ? 'bg-white text-ink shadow' : 'text-white/70 hover:text-white'}`}
    >
      {label}
    </button>
  )
  return (
    <div className="px-4">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/50">{en ? 'Theme' : 'Thème'}</p>
      <div role="group" aria-label={en ? 'Admin theme' : 'Thème de l’Admin'} className="flex gap-1 rounded-lg bg-white/10 p-1">
        {button('clair', en ? 'Light' : 'Clair')}
        {button('sombre', en ? 'Dark' : 'Sombre')}
        {button('auto', 'Auto')}
      </div>
    </div>
  )
}
