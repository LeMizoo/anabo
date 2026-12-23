'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { useConsent } from '@/lib/consent'
import { PUBLIC_NEWS_EVENT, PUBLIC_TIPS, TIP_DAYS, type PublicNewsLang, type PublicTip } from '@/lib/public-news'
import { useCopy } from '@/lib/use-copy'

const TIP_LAST_KEY = 'anabo-tip-last'
const TIP_INDEX_KEY = 'anabo-tip-index'
/** Une seule carte par visite */
const CARD_SESSION_KEY = 'anabo-card-session'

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

/** Pas plus d'une carte tous les TIP_DAYS jours. */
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
 * Carte « Salama » du site public (en bas à gauche) : l'accueil de Vonjy (titre et phrase dans Textes du site,
 * rubrique publicNewsUi, identiques dans les trois langues) puis un conseil adapté à la page (PUBLIC_TIPS).
 * Attend le choix des cookies, la fermeture des vœux de fêtes et de la carte d'installation. Rien n'est demandé au navigateur.
 * Aperçu : ?astuce=1 (ou ?salama=1).
 */
/** circuitSlugs : circuits ayant une fiche dans Sanity (conseil « circuit »), transmis par le layout. */
export function PublicNews({ locale, circuitSlugs = [] }: { locale: string; circuitSlugs?: string[] }) {
  const ui = useCopy('publicNewsUi')
  const lang: PublicNewsLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const pathname = usePathname() || ''
  const { ready, consent } = useConsent()
  const [tip, setTip] = useState<{ tip: PublicTip; href: string } | null>(null)
  const [open, setOpen] = useState(false)
  const quiet = QUIET_PAGES.test(pathname)

  useEffect(() => {
    if (!ready || consent === null || quiet || open) return
    const params = new URLSearchParams(window.location.search)
    const force = params.get('astuce') === '1' || params.get('salama') === '1'
    let cardShownThisVisit = false
    try {
      cardShownThisVisit = !!sessionStorage.getItem(CARD_SESSION_KEY)
    } catch {
      // Sans stockage de session : on ne limite pas
    }
    if (cardShownThisVisit && !force) return
    const chosenTip = force || tipAllowed() ? pickTip(pathname, circuitSlugs) : null
    if (!chosenTip) return
    // ~20 s sur la page, pour ne pas interrompre une première lecture
    const wait = force ? 1000 : 20000
    let elapsed = 0
    const timer = window.setInterval(() => {
      elapsed += 1000
      const busy = document.querySelector('[role="dialog"][aria-modal="true"]') || document.querySelector('[data-install-prompt]:not([data-public-news])')
      if (elapsed >= wait && !busy) {
        window.clearInterval(timer)
        setTip(chosenTip)
        setOpen(true)
        try {
          sessionStorage.setItem(CARD_SESSION_KEY, '1')
          localStorage.setItem(TIP_LAST_KEY, String(Date.now()))
          if (chosenTip.tip.context === 'any') localStorage.setItem(TIP_INDEX_KEY, String(Number(localStorage.getItem(TIP_INDEX_KEY) || 0) + 1))
        } catch {
          // Sans stockage : rien n'est retenu
        }
      }
    }, 1000)
    return () => window.clearInterval(timer)
    // Relancé à chaque page : le conseil s'adapte à la page où il apparaît
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, consent, pathname, quiet, circuitSlugs])

  const tipText = tip?.tip.text[lang]
  const shown = open && !quiet && !!tip && !!tipText

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PUBLIC_NEWS_EVENT, { detail: shown }))
  }, [shown])

  const close = () => setOpen(false)

  if (!shown || !tip || !tipText) return null

  return (
    <aside
      data-install-prompt=""
      data-public-news=""
      aria-labelledby="public-news-title"
      className="public-news fixed bottom-4 left-3 right-20 z-[65] overflow-hidden rounded-2xl border border-accent/30 bg-white shadow-2xl sm:left-4 sm:right-auto sm:w-[23rem] print:hidden"
    >
      <div className="flex items-start gap-2.5 bg-[#13302A] px-4 py-3 text-white">
        <span className="mt-0.5 text-lg leading-none" aria-hidden="true">👋</span>
        <div className="min-w-0 flex-1">
          <h2 id="public-news-title" className="text-[0.95rem] font-semibold">{ui.heading}</h2>
          {ui.intro && <p className="mt-0.5 text-[0.78rem] leading-5 text-white/80">{ui.intro}</p>}
        </div>
        <button type="button" onClick={close} aria-label={ui.close} className="rounded-full p-1 text-white/70 transition hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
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
    </aside>
  )
}
