'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowRight, MessageCircle, X } from 'lucide-react'
import { OFFICIAL_CONTACT, whatsappHref } from '@/lib/contact'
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

// Pages où l'on ne dérange pas : demande de devis, suivi, compte, My Way
const QUIET_PAGES = /^\/[a-z]{2}\/(devis|contact|compte|my-way)(\/|$)/

/**
 * Carte « Salama » du site public (en bas à gauche) : l'accueil de Vonjy (titre et phrase dans Textes du site,
 * rubrique publicNewsUi, identiques dans les trois langues) puis un conseil adapté à la page (PUBLIC_TIPS).
 * Revient à chaque actualisation avec un autre conseil, plus une liste d'autres idées (23/12/2026).
 * N'attend plus le choix des cookies (23/12/2026) : se place au-dessus de la bannière ; attend la fermeture des vœux de fêtes et de la carte d'installation. Rien n'est demandé au navigateur.
 * Depuis le 29/12/2026 : la photo de Vonjy en tête, un seul bouton principal, WhatsApp ; les autres idées sont repliées.
 * Aperçu : ?astuce=1 (ou ?salama=1).
 */
/** circuitSlugs : circuits ayant une fiche dans Sanity (conseil « circuit »), transmis par le layout. */
export function PublicNews({ locale, circuitSlugs = [] }: { locale: string; circuitSlugs?: string[] }) {
  const ui = useCopy('publicNewsUi')
  const lang: PublicNewsLang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const pathname = usePathname() || ''
  const [tip, setTip] = useState<ChosenTip | null>(null)
  const [others, setOthers] = useState<ChosenTip[]>([])
  // Une fois par chargement de page : revient à chaque actualisation, pas à chaque clic dans le site
  const shownThisLoad = useRef(false)
  const [open, setOpen] = useState(false)
  const quiet = QUIET_PAGES.test(pathname)
  // Textes des conseils : Textes du site > Général > Carte « Salama » (tip_<clé>_title / _body / _link)
  const textOf = (tip: PublicTip) => ({ title: ui[`tip_${tip.key}_title`] || '', body: ui[`tip_${tip.key}_body`] || '', link: ui[`tip_${tip.key}_link`] || '' })

  useEffect(() => {
    if (quiet || open) return
    const params = new URLSearchParams(window.location.search)
    const force = params.get('astuce') === '1' || params.get('salama') === '1'
    if (shownThisLoad.current && !force) return
    const chosen = pickTips(pathname, circuitSlugs, (t) => !!textOf(t).title)
    if (!chosen) return
    // ~10 s sur la page (23/12/2026), même si le visiteur n'a pas encore choisi pour les cookies
    const wait = force ? 1000 : 10000
    let elapsed = 0
    const timer = window.setInterval(() => {
      elapsed += 1000
      // Bannière des cookies trop haute (petit écran) : attendre qu'elle se referme
      const banner = document.querySelector('[data-cookie-banner]')
      const bannerTooTall = banner ? banner.getBoundingClientRect().top < 420 : false
      const busy = document.querySelector('[role="dialog"][aria-modal="true"]') || document.querySelector('[data-install-prompt]:not([data-public-news])') || bannerTooTall
      if (elapsed >= wait && !busy) {
        window.clearInterval(timer)
        shownThisLoad.current = true
        setTip(chosen.main)
        setOthers(chosen.others)
        setOpen(true)
      }
    }, 1000)
    return () => window.clearInterval(timer)
    // Relancé à chaque page : le conseil s'adapte à la page où il apparaît
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, quiet, circuitSlugs])

  const tipText = tip ? textOf(tip.tip) : null
  const shown = open && !quiet && !!tip && !!tipText

  useEffect(() => {
    window.dispatchEvent(new CustomEvent(PUBLIC_NEWS_EVENT, { detail: shown }))
  }, [shown])

  const close = () => setOpen(false)

  // Bannière des cookies ouverte : la carte se place juste au-dessus pour rester visible
  const [bannerOffset, setBannerOffset] = useState(0)
  useEffect(() => {
    if (!shown) return
    const update = () => {
      const banner = document.querySelector('[data-cookie-banner]')
      setBannerOffset(banner ? Math.max(0, window.innerHeight - banner.getBoundingClientRect().top) + 12 : 0)
    }
    update()
    const timer = window.setInterval(update, 500)
    return () => window.clearInterval(timer)
  }, [shown])

  if (!shown || !tip || !tipText) return null

  return (
    <aside
      data-install-prompt=""
      data-public-news=""
      aria-labelledby="public-news-title"
      style={bannerOffset ? { bottom: bannerOffset, maxHeight: `calc(100dvh - ${bannerOffset}px - 5rem)` } : undefined}
      className="public-news fixed bottom-4 left-3 right-20 z-[65] flex max-h-[calc(100dvh-6rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-accent/30 sm:left-4 sm:right-auto sm:w-[23rem] print:hidden"
    >
      {/* Vonjy en photo : on voit tout de suite qui parle */}
      <div className="relative h-32 shrink-0 sm:h-44 [@media(max-height:700px)]:h-24">
        <Image src="/sary/vonjy-accueil.jpeg" alt={ui.photoAlt || ''} fill sizes="368px" className="object-cover object-[50%_73%]" />
        <span className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#13302A] to-transparent" aria-hidden="true" />
        <button type="button" onClick={close} aria-label={ui.close} className="absolute right-2.5 top-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#13302A]/75 text-white transition hover:bg-[#13302A]">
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
      <div className="min-h-0 overflow-y-auto px-5 py-4">
        <p className="font-semibold text-ink">{tipText.title}</p>
        <p className="mt-1 text-sm leading-5 text-ink/75 [@media(max-height:560px)]:hidden">{tipText.body}</p>
        <Link href={`/${lang}${tip.href}`} onClick={close} className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-5 py-2 text-center font-semibold text-white transition hover:opacity-90">
          {tipText.link}
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Link>
        <a href={whatsappHref(OFFICIAL_CONTACT.whatsapp)} target="_blank" rel="noopener noreferrer" onClick={close} className="mt-1 flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-ink underline-offset-4 hover:underline">
          <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {ui.write}
        </a>
        {others.length > 0 && (
          <details className="border-t border-ink/10 pt-2">
            <summary className="flex min-h-9 cursor-pointer items-center justify-center text-xs font-medium text-ink/70">{ui.moreIdeas}</summary>
            <ul className="space-y-1 pb-1">
              {others.map((o) => (
                <li key={o.tip.id}>
                  <Link href={`/${lang}${o.href}`} onClick={close} className="block py-1 text-sm font-medium text-accent underline-offset-4 hover:underline">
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
