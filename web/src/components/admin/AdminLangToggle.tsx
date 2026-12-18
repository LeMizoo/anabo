'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { ADMIN_LANG_COOKIE, type AdminLang } from '@/lib/admin-lang-shared'

/** Langue de l'Admin : FR / EN (cookie mémorisé un an sur l'appareil). Les messages aux clients gardent leur langue. */
export function AdminLangToggle({ lang }: { lang: AdminLang }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const choose = (value: AdminLang) => {
    if (value === lang) return
    document.cookie = `${ADMIN_LANG_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.lang = value
    startTransition(() => router.refresh())
  }
  const button = (value: AdminLang, label: string, title: string) => (
    <button
      type="button"
      onClick={() => choose(value)}
      aria-pressed={lang === value}
      title={title}
      lang={value}
      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${lang === value ? 'bg-white text-ink shadow' : 'text-white/70 hover:text-white'}`}
    >
      {label}
    </button>
  )
  return (
    <div className={`px-4 ${pending ? 'opacity-60' : ''}`}>
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/50">{lang === 'en' ? 'Language' : 'Langue'}</p>
      <div role="group" aria-label={lang === 'en' ? 'Admin language' : 'Langue de l’Admin'} className="flex gap-1 rounded-lg bg-white/10 p-1">
        {button('fr', 'Français', 'Afficher l’Admin en français')}
        {button('en', 'English', 'Show the Admin in English')}
      </div>
    </div>
  )
}
