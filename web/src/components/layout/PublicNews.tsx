'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, X } from 'lucide-react'
import { HeroActions } from '@/components/pages/HeroActions'
import { PUBLIC_NEWS_EVENT, PUBLIC_TIPS, type PublicNewsLang, type PublicTip } from '@/lib/public-news'
import { useCopy } from '@/lib/use-copy'
import { AccentTitle } from '@/components/ui/AccentTitle'

const TIP_INDEX_KEY = 'anabo-tip-index'

type ChosenTip = { tip: PublicTip; href: string }

/**
 * Conseils de la page : celui adapté à la page (circuit, idées de circuits, profil) puis les conseils généraux.
 * À chaque affichage (chaque actualisation), le suivant de la liste : le texte et le lien changent.
 */
function pickTips(pathname: string, circuitSlugs: string[], hasText: (tip: PublicTip) => boolean): { main: ChosenTip; others: ChosenTip[] } | null {
  const [, , slug = ''] = pathname.split('/')
  const context = circuitSlugs.includes(slug) ? 'circuit' : slug === 'tour-ideas' ? 'tour-ideas' : slug === 'chauffeur-guide' ? 'profile' : 'any'
  const pool = [...PUBLIC_TIPS.filter((t) => context !== 'any' && t.context === context), ...PUBLIC_TIPS.filter((t) => t.context === 'any')].filter(hasText)
  if (!pool.length) return null
  let index = 0
  try {
    index = Number(localStorage.getItem(TIP_INDEX_KEY) || 0) || 0
    localStorage.setItem(TIP_INDEX_KEY, String(index + 1))
  } catch {
    // Sans stockage : premier conseil
  }
  const withHref = (tip: PublicTip): ChosenTip => ({ tip, href: tip.href.replace('{slug}', encodeURIComponent(slug)) })
  const start = index % pool.length
  const ordered = [...pool.slice(start), ...pool.slice(0, start)]
  return { main: withHref(ordered[0]), others: ordered.slice(1, 4).map(withHref) }
}

// Pages de formulaire ou d'espace client : le mini Vonjy s'efface pour ne rien cacher
const HIDDEN_PAGES = /^\/[a-z]{2}\/(devis|contact|compte)(\/|$)/
/** La bulle se replie seule après ce délai ; le médaillon reste. */
const BUBBLE_MS = 14000

type Mode = 'waiting' | 'bubble' | 'mini' | 'open'

/**
 * Le « mini moi » de Vonjy (29/12/2026) : son médaillon, en bas à gauche, accompagne le visiteur sur tout le site.
 * 1. Peu après l'arrivée, une bulle dit « Salama, here is Vonjy! » et sa phrase (Textes du site, publicNewsUi, mot pour mot
 *    et identiques dans les trois langues). Une fois par chargement de page ; elle se replie seule.
 * 2. Un toucher ouvre son mini-guide : un conseil adapté à la page (PUBLIC_TIPS, un autre à chaque ouverture),
 *    les quatre boutons du site et d'autres idées. Fermé, il redevient médaillon.
 * Attend la fin des vœux de fêtes ; laisse la place à la carte d'installation ; se tient au-dessus du bandeau des cookies.
 * Aperçu immédiat : ?salama=1 (ou ?astuce=1).
 */
/** circuitSlugs : circuits ayant une fiche dans Sanity (conseil « circuit »), transmis par le layout. */
export function PublicNews({ locale, circuitSlugs = [] }: { locale: string; circuitSlugs?: string[] }) {
  const ui = useCopy('publicNewsUi')
  const lang: PublicNewsLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const pathname = usePathname() || ''
  const slug = pathname.split('/')[2] || ''
  const [mode, setMode] = useState<Mode>('waiting')
  const [tips, setTips] = useState<{ main: ChosenTip; others: ChosenTip[] } | null>(null)
  const [bottom, setBottom] = useState(0)
  const [yielding, setYielding] = useState(false)
  const miniRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const hiddenPage = HIDDEN_PAGES.test(pathname)
  // Textes des conseils : Textes du site > Général > Carte « Salama » (tip_<clé>_title / _body / _link)
  const textOf = (tip: PublicTip) => ({ title: ui[`tip_${tip.key}_title`] || '', body: ui[`tip_${tip.key}_body`] || '', link: ui[`tip_${tip.key}_link`] || '' })

  // Première apparition : ~3 s après l'arrivée, une fois les vœux ou une fenêtre refermés
  useEffect(() => {
    if (mode !== 'waiting' || hiddenPage) return
    const params = new URLSearchParams(window.location.search)
    const wait = params.get('salama') === '1' || params.get('astuce') === '1' ? 500 : 3000
    const started = Date.now()
    const timer = window.setInterval(() => {
      if (Date.now() - started < wait || document.querySelector('[role="dialog"][aria-modal="true"]')) return
      setMode('bubble')
    }, 500)
    return () => window.clearInterval(timer)
  }, [mode, hiddenPage])

  useEffect(() => {
    if (mode !== 'bubble') return
    const timer = window.setTimeout(() => setMode('mini'), BUBBLE_MS)
    return () => window.clearTimeout(timer)
  }, [mode])

  // Autre page : le mini-guide se referme (son conseil était celui de la page quittée)
  useEffect(() => {
    setMode((current) => (current === 'open' ? 'mini' : current))
  }, [pathname])

  // La carte d'installation attend que la bulle ou le mini-guide soit replié
  const busy = !hiddenPage && (mode === 'bubble' || mode === 'open')
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PUBLIC_NEWS_EVENT, { detail: busy }))
  }, [busy])

  // Bandeau des cookies ouvert : juste au-dessus. Carte d'installation affichée (même coin) : lui laisser la place.
  useEffect(() => {
    if (mode === 'waiting' || hiddenPage) return
    const update = () => {
      const banner = document.querySelector('[data-cookie-banner]')
      setBottom(banner ? Math.max(0, window.innerHeight - banner.getBoundingClientRect().top) + 12 : 0)
      setYielding(!!document.querySelector('[data-install-prompt]:not([data-public-news])'))
    }
    update()
    const timer = window.setInterval(update, 500)
    return () => window.clearInterval(timer)
  }, [mode, hiddenPage])

  const close = () => {
    setMode('mini')
    window.requestAnimationFrame(() => miniRef.current?.focus({ preventScroll: true }))
  }
  const open = () => {
    const chosen = pickTips(pathname, circuitSlugs, (t) => !!textOf(t).title)
    setTips(chosen)
    setMode('open')
    window.requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }))
  }

  if (mode === 'waiting' || hiddenPage || yielding) return null

  if (mode === 'open') {
    const main = tips && { ...tips.main, text: textOf(tips.main.tip) }
    return (
      <aside
        data-install-prompt=""
        data-public-news=""
        aria-labelledby="public-news-title"
        onKeyDown={(event) => event.key === 'Escape' && close()}
        style={bottom ? { bottom, maxHeight: `calc(100dvh - ${bottom}px - 5rem)` } : undefined}
        className="public-news fixed bottom-4 left-3 right-20 z-[65] flex max-h-[calc(100dvh-6rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-accent/30 sm:left-4 sm:right-auto sm:w-[23rem] print:hidden"
      >
        {/* Vonjy en photo : on voit tout de suite qui parle */}
        <div className="relative h-28 shrink-0 sm:h-36 [@media(max-height:700px)]:h-20">
          <Image src="/sary/vonjy-accueil.jpeg" alt={ui.photoAlt || ''} fill sizes="368px" className="object-cover object-[50%_73%]" />
          <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#13302A] to-transparent" aria-hidden="true" />
          <button ref={closeRef} type="button" onClick={close} aria-label={ui.close} className="absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#13302A]/75 text-white transition hover:bg-[#13302A]">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="shrink-0 bg-[#13302A] px-5 pb-4 text-white">
          <h2 id="public-news-title" className="flex items-start gap-2 font-sans text-2xl leading-tight text-white sm:text-[1.7rem]">
            <span className="min-w-0"><AccentTitle text={ui.heading} light /></span>
            <span className="public-news-wave shrink-0" aria-hidden="true">👋</span>
          </h2>
          {ui.intro && <p className="mt-1.5 text-sm leading-5 text-white/90">{ui.intro}</p>}
        </div>
        {/* Un lien suivi : le guide se replie, le médaillon reste */}
        <div className="min-h-0 overflow-y-auto px-5 py-4" onClick={(event) => (event.target as HTMLElement).closest('a') && setMode('mini')}>
          {main && (
            <>
              <p className="font-semibold text-ink">{main.text.title}</p>
              <p className="mt-1 text-sm leading-5 text-ink/75">{main.text.body}</p>
              <Link href={`/${lang}${main.href}`} className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline">
                {main.text.link}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </>
          )}
          <HeroActions locale={lang} onCard circuitSlug={circuitSlugs.includes(slug) ? slug : undefined} />
          {tips && tips.others.length > 0 && (
            <details className="mt-3 border-t border-ink/10 pt-2">
              <summary className="flex min-h-9 cursor-pointer items-center justify-center text-xs font-medium text-ink/70">{ui.moreIdeas}</summary>
              <ul className="space-y-1 pb-1">
                {tips.others.map((o) => (
                  <li key={o.tip.id}>
                    <Link href={`/${lang}${o.href}`} className="block py-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
                      {textOf(o.tip).title} →
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </aside>
    )
  }

  return (
    // Téléphone et tablette : au-dessus des barres de devis collées en bas
    <div
      data-mini-vonjy=""
      style={bottom ? { bottom } : undefined}
      className="public-news pointer-events-none fixed bottom-[5.25rem] left-3 right-20 z-[65] flex items-end gap-3 sm:left-4 sm:right-auto lg:bottom-5 print:hidden"
    >
      <button
        ref={miniRef}
        type="button"
        onClick={open}
        aria-label={`${ui.heading} ${ui.openGuide}`}
        title={ui.openGuide}
        className="mini-vonjy pointer-events-auto relative h-12 w-12 shrink-0 sm:h-14 sm:w-14 rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-accent lg:h-[4.5rem] lg:w-[4.5rem]"
      >
        <Image src="/vonjy-mini.webp" alt="" width={88} height={88} className="h-full w-full rounded-full border-[3px] border-white object-cover shadow-[0_14px_30px_-10px_rgba(19,48,42,0.75)] ring-2 ring-accent" />
        <span className="public-news-wave absolute -right-1.5 -top-1.5 text-base sm:text-xl lg:text-2xl" aria-hidden="true">👋</span>
      </button>
      {/* Téléphone : bulle large et basse au-dessus du médaillon ; dès 640 px, à côté de lui */}
      {mode === 'bubble' && (
        <div role="status" className="pointer-events-auto absolute bottom-full left-0 mb-3 w-[calc(100vw-1.5rem)] min-w-0 max-w-[19rem] rounded-2xl rounded-bl-sm bg-[#13302A] text-white shadow-2xl sm:relative sm:bottom-auto sm:left-auto sm:w-auto">
          <button type="button" onClick={open} className="block w-full rounded-2xl py-3 pl-4 pr-11 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-accent">
            <span className="block text-lg leading-tight"><AccentTitle text={ui.heading} light /></span>
            {ui.intro && <span className="mt-1 block text-sm leading-5 text-white/90">{ui.intro}</span>}
          </button>
          <button type="button" onClick={() => setMode('mini')} aria-label={ui.close} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition hover:text-white">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
