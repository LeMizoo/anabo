'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Lightbulb, Sparkles, X } from 'lucide-react'
import { useConsent } from '@/lib/consent'
import {
  NEWS_DAYS,
  PUBLIC_NEWS,
  PUBLIC_NEWS_EVENT,
  PUBLIC_TIPS,
  TIP_DAYS,
  type PublicNewsItem,
  type PublicNewsLang,
  type PublicTip,
} from '@/lib/public-news'

const SEEN_KEY = 'anabo-news-seen'
const TIP_LAST_KEY = 'anabo-tip-last'
const TIP_INDEX_KEY = 'anabo-tip-index'
/** Une seule carte (nouveauté ou conseil) par visite */
const CARD_SESSION_KEY = 'anabo-card-session'

const UI: Record<PublicNewsLang, { heading: string; tipHeading: string; close: string; ok: string; later: string }> = {
  fr: { heading: 'Nouveau sur le site', tipHeading: 'Le conseil de Vonjy', close: 'Fermer', ok: 'Compris', later: 'Plus tard' },
  en: { heading: 'New on the website', tipHeading: 'Vonjy’s tip', close: 'Close', ok: 'Got it', later: 'Later' },
  it: { heading: 'Novità sul sito', tipHeading: 'Il consiglio di Vonjy', close: 'Chiudi', ok: 'Ho capito', later: 'Più tardi' },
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

/** Conseil adapté à la page ; sinon un conseil général, à tour de rôle. */
function pickTip(pathname: string, circuitSlugs: string[]): { tip: PublicTip; href: string } | null {
  const [, , slug = ''] = pathname.split('/')
  const context = circuitSlugs.includes(slug) ? 'circuit' : slug === 'tour-ideas' ? 'tour-ideas' : slug === 'chauffeur-guide' ? 'profile' : 'any'
  let tip = context === 'any' ? undefined : PUBLIC_TIPS.find((t) => t.context === context)
  if (!tip) {
    const general = PUBLIC_TIPS.filter((t) => t.context === 'any')
    let index = 0
    try {
      index = Number(localStorage.getItem(TIP_INDEX_KEY) || 0) % general.length
    } catch {
      // Sans stockage : premier conseil
    }
    tip = general[index]
  }
  if (!tip) return null
  return { tip, href: tip.href.replace('{slug}', encodeURIComponent(slug)) }
}

/** Pas plus d'un conseil tous les TIP_DAYS jours. */
function tipAllowed(): boolean {
  try {
    const last = Number(localStorage.getItem(TIP_LAST_KEY) || 0)
    return Date.now() - last > TIP_DAYS * 86_400_000
  } catch {
    return false
  }
}

// Pages où l'on ne dérange pas : demande de devis, suivi, compte, My Way
const QUIET_PAGES = /^\/[a-z]{2}\/(devis|contact|compte|my-way)(\/|$)/

/**
 * Carte flottante du site public (en bas à gauche) :
 * - « Nouveau sur le site » : nouveautés de src/lib/public-news.ts, une seule fois par visiteur ;
 * - sinon « Le conseil de Vonjy » : une suggestion pour demander un devis gratuit, adaptée à la page.
 * Attend le choix des cookies, la fermeture des vœux de fêtes et de la carte d'installation. Rien n'est demandé au navigateur.
 * Aperçus : ?nouveautes=1 et ?astuce=1.
 */
/** circuitSlugs : circuits ayant une fiche dans Sanity (astuce « circuit »), transmis par le layout. */
export function PublicNews({ locale, circuitSlugs = [] }: { locale: string; circuitSlugs?: string[] }) {
  const lang: PublicNewsLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const pathname = usePathname() || ''
  const { ready, consent } = useConsent()
  const [items, setItems] = useState<PublicNewsItem[]>([])
  const [tip, setTip] = useState<{ tip: PublicTip; href: string } | null>(null)
  const [open, setOpen] = useState(false)
  const quiet = QUIET_PAGES.test(pathname)

  useEffect(() => {
    if (!ready || consent === null || quiet || open) return
    const params = new URLSearchParams(window.location.search)
    const forceNews = params.get('nouveautes') === '1'
    const forceTip = params.get('astuce') === '1'
    let cardShownThisVisit = false
    try {
      cardShownThisVisit = !!sessionStorage.getItem(CARD_SESSION_KEY)
    } catch {
      // Sans stockage de session : on ne limite pas
    }
    if (cardShownThisVisit && !forceNews && !forceTip) return
    const news = forceTip ? [] : pendingNews(forceNews)
    const chosenTip = !news.length && (forceTip || tipAllowed()) ? pickTip(pathname, circuitSlugs) : null
    if (!news.length && !chosenTip) return
    // Nouveautés : ~6 s de visite ; conseil : ~20 s sur la page, pour ne pas interrompre une première lecture
    const wait = forceNews || forceTip ? 1000 : news.length ? 6000 : 20000
    let elapsed = 0
    const timer = window.setInterval(() => {
      elapsed += 1000
      const busy = document.querySelector('[role="dialog"][aria-modal="true"]') || document.querySelector('[data-install-prompt]:not([data-public-news])')
      if (elapsed >= wait && !busy) {
        window.clearInterval(timer)
        setItems(news)
        setTip(chosenTip)
        setOpen(true)
        try {
          sessionStorage.setItem(CARD_SESSION_KEY, '1')
        } catch {
          // Sans stockage de session
        }
        if (chosenTip) {
          try {
            localStorage.setItem(TIP_LAST_KEY, String(Date.now()))
            if (chosenTip.tip.context === 'any') localStorage.setItem(TIP_INDEX_KEY, String(Number(localStorage.getItem(TIP_INDEX_KEY) || 0) + 1))
          } catch {
            // Sans stockage : rien n'est retenu
          }
        }
      }
    }, 1000)
    return () => window.clearInterval(timer)
    // Relancé à chaque page : un conseil s'adapte à la page où il apparaît
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, consent, pathname, quiet, circuitSlugs])

  const shown = open && !quiet && (items.length > 0 || tip !== null)

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PUBLIC_NEWS_EVENT, { detail: shown }))
  }, [shown])

  const close = () => {
    setOpen(false)
    if (!items.length) return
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
  const isTip = items.length === 0 && tip !== null
  const tipText = tip?.tip.text[lang]

  return (
    <aside
      data-install-prompt=""
      data-public-news=""
      aria-labelledby="public-news-title"
      className="public-news fixed bottom-4 left-3 right-20 z-[65] overflow-hidden rounded-2xl border border-accent/30 bg-white shadow-2xl sm:left-4 sm:right-auto sm:w-[23rem] print:hidden"
    >
      <div className="flex items-center gap-2 bg-[#13302A] px-4 py-2.5 text-white">
        {isTip ? <Lightbulb className="h-4 w-4 text-[#E9B949]" aria-hidden="true" /> : <Sparkles className="h-4 w-4 text-[#E9B949]" aria-hidden="true" />}
        <h2 id="public-news-title" className="flex-1 text-sm font-semibold">{isTip ? ui.tipHeading : ui.heading}</h2>
        <button type="button" onClick={close} aria-label={ui.close} className="rounded-full p-1 text-white/70 transition hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {isTip && tip && tipText ? (
        <>
          <div className="px-4 py-3">
            <p className="text-sm font-semibold text-ink">{tipText.title}</p>
            <p className="mt-1 text-[0.82rem] leading-5 text-ink/75">{tipText.body}</p>
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-ink/10 px-4 py-2.5">
            <button type="button" onClick={close} className="text-sm font-medium text-ink/60 hover:text-ink">
              {ui.later}
            </button>
            <Link href={`/${lang}${tip.href}`} onClick={close} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white transition hover:opacity-90">
              {tipText.link}
            </Link>
          </div>
        </>
      ) : (
        <>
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
        </>
      )}
    </aside>
  )
}
