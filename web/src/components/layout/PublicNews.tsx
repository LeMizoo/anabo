'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Sparkles, X } from 'lucide-react'
import { useConsent } from '@/lib/consent'
import { NEWS_DAYS, PUBLIC_NEWS, PUBLIC_NEWS_EVENT, type PublicNewsItem, type PublicNewsLang } from '@/lib/public-news'

const SEEN_KEY = 'anabo-news-seen'

const UI: Record<PublicNewsLang, { heading: string; close: string; ok: string }> = {
  fr: { heading: 'Nouveau sur le site', close: 'Fermer les nouveautés', ok: 'Compris' },
  en: { heading: 'New on the website', close: 'Close the news', ok: 'Got it' },
  it: { heading: 'Novità sul sito', close: 'Chiudi le novità', ok: 'Ho capito' },
}

function readSeen(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** Nouveautés récentes pas encore vues par ce visiteur (aperçu de toutes : ?nouveautes=1). */
function pendingNews(force: boolean): PublicNewsItem[] {
  const seen = new Set(readSeen())
  const limit = Date.now() - NEWS_DAYS * 86_400_000
  return PUBLIC_NEWS.filter((n) => force || (!seen.has(n.id) && new Date(n.date + 'T00:00:00+03:00').getTime() >= limit)).slice(0, 3)
}

/**
 * Carte « Nouveau sur le site » (site public) : annonce les nouveautés de src/lib/public-news.ts,
 * une seule fois par visiteur. Attend le choix des cookies, la fermeture des vœux de fêtes et de la carte d'installation,
 * pour ne jamais se superposer à elles. Rien n'est demandé au navigateur (pas de notification système).
 */
export function PublicNews({ locale }: { locale: string }) {
  const lang: PublicNewsLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const pathname = usePathname()
  const { ready, consent } = useConsent()
  const [items, setItems] = useState<PublicNewsItem[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!ready || consent === null) return
    const force = new URLSearchParams(window.location.search).get('nouveautes') === '1'
    const list = pendingNews(force)
    if (!list.length) return
    setItems(list)
    let elapsed = 0
    // Attendre ~6 s de visite, puis que plus rien d'autre n'occupe l'écran (vœux, installation)
    const timer = window.setInterval(() => {
      elapsed += 1000
      const busy = document.querySelector('[role="dialog"][aria-modal="true"]') || document.querySelector('[data-install-prompt]:not([data-public-news])')
      if (elapsed >= (force ? 1000 : 6000) && !busy) {
        window.clearInterval(timer)
        setOpen(true)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [ready, consent])

  // Pas pendant une demande de devis ou un paiement
  const hiddenHere = /\/(devis|contact)(\/|$)/.test(pathname || '')
  const shown = open && !hiddenHere && items.length > 0

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PUBLIC_NEWS_EVENT, { detail: shown }))
  }, [shown])

  const close = () => {
    setOpen(false)
    try {
      const seen = new Set(readSeen())
      items.forEach((n) => seen.add(n.id))
      localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seen).slice(-50)))
    } catch {
      // Sans stockage : la carte pourra revenir à la prochaine visite
    }
  }

  if (!shown) return null
  const ui = UI[lang]

  return (
    <aside
      data-install-prompt=""
      data-public-news=""
      aria-labelledby="public-news-title"
      className="public-news fixed bottom-4 left-3 right-20 z-[65] overflow-hidden rounded-2xl border border-accent/30 bg-white shadow-2xl sm:left-4 sm:right-auto sm:w-[23rem] print:hidden"
    >
      <div className="flex items-center gap-2 bg-[#13302A] px-4 py-2.5 text-white">
        <Sparkles className="h-4 w-4 text-[#E9B949]" aria-hidden="true" />
        <h2 id="public-news-title" className="flex-1 text-sm font-semibold">{ui.heading}</h2>
        <button type="button" onClick={close} aria-label={ui.close} className="rounded-full p-1 text-white/70 transition hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ul className="max-h-[50vh] divide-y divide-ink/10 overflow-y-auto">
        {items.map((n) => {
          const t = n.text[lang]
          return (
            <li key={n.id} className="px-4 py-3">
              <p className="text-sm font-semibold text-ink">{t.title}</p>
              <p className="mt-1 text-[0.82rem] leading-5 text-ink/75">{t.body}</p>
              {n.href && t.link && (
                <Link href={`/${lang}${n.href}`} onClick={close} className="mt-1.5 inline-block text-[0.82rem] font-semibold text-accent underline underline-offset-4">
                  {t.link} →
                </Link>
              )}
            </li>
          )
        })}
      </ul>
      <div className="border-t border-ink/10 px-4 py-2.5 text-right">
        <button type="button" onClick={close} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white transition hover:opacity-90">
          {ui.ok}
        </button>
      </div>
    </aside>
  )
}
