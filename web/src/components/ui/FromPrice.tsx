'use client'

import { createContext, useContext, type MouseEvent, type ReactNode } from 'react'
import Link from 'next/link'
import { useLocale } from 'next-intl'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'
import { Calculator } from 'lucide-react'

export type FromPriceValue = { total: number; currency: string } | null

const FromPriceContext = createContext<FromPriceValue>(null)

/** Évènement : ouvrir la demande de devis déjà présente sur la page (detail.circuit facultatif). */
export const OPEN_QUOTE_EVENT = 'anabo-open-quote'

/** Prix « dès » du site (siteFromPrice), fourni par le layout public. */
export function FromPriceProvider({ value, children }: { value: FromPriceValue; children: ReactNode }) {
  return <FromPriceContext.Provider value={value}>{children}</FromPriceContext.Provider>
}

const TONES = {
  dark: 'border-ink/20 text-ink',
  light: 'border-white/40 text-white',
  hero: 'border-white/60 text-white backdrop-blur-sm lg:border-ink/20 lg:text-ink lg:backdrop-blur-none',
  solid: 'border-ink/10 bg-white text-ink shadow-[0_12px_28px_-12px_rgba(19,48,42,0.6)]',
} as const
const HEIGHTS = { sm: 'h-10', md: 'h-11', lg: 'h-12' } as const

/**
 * Prix estimatif collé au bouton « Réserver mon voyage » : « Dès 1 752 € ».
 * price : prix d'un circuit précis ; sans prix, celui du site ; null = rien.
 */
export function FromPriceTag({ price, tone = 'dark', size = 'lg', custom, href }: { price?: FromPriceValue; tone?: keyof typeof TONES; size?: keyof typeof HEIGHTS; custom?: PriceText | null; href?: string }) {
  const sitePrice = useContext(FromPriceContext)
  const locale = useLocale()
  const copy = useCopy('quoteBar')
  const value = price === undefined ? sitePrice : price
  // Signet : la case prix ouvre directement la demande de devis, là où se trouve l'estimation
  const link = href || `/${locale}/contact?devis=1`
  // Véhicule : le tarif par jour est déjà sur sa carte, la case mène à l'estimation du voyage (29/12/2026)
  if (custom) return <PriceChip top="" main={copy.estimatedPrice} title={`${copy.estimatedPrice} · ${custom.title}`} wrap tone={tone} size={size} href={link} />
  // Explicitement null (escapades) : pas de case. Prix inconnu : la case « Estimation » ouvre quand même la demande.
  if (price === null) return null
  if (!value) return <PriceChip top="" main={copy.priceEstimate} title={copy.priceEstimate} tone={tone} size={size} href={link} />
  const amount = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { style: 'currency', currency: value.currency, maximumFractionDigits: 0 }).format(value.total)
  return <PriceChip top={copy.priceFrom} main={amount} title={fill(copy.priceTitle, { amount })} tone={tone} size={size} href={link} />
}

/** Case « Estimated price » d'un véhicule ; title : son tarif, lu par les lecteurs d'écran (« 4x4 · 60 € / jour »). */
export type PriceText = { title: string }

/** Déjà sur la page de la demande : l'ouvrir sans recharger. */
function openQuoteHere(event: MouseEvent, href: string) {
  const url = new URL(href, window.location.origin)
  if (url.pathname !== window.location.pathname) return
  event.preventDefault()
  window.dispatchEvent(new CustomEvent(OPEN_QUOTE_EVENT, { detail: { circuit: url.searchParams.get('circuit') || undefined } }))
}

const ESTIMATE_ALIGN = { left: 'justify-start', center: 'justify-center', right: 'justify-end' } as const
/** Fond blanc cerclé de la couleur d'accent : se repère sur une photo, un fond clair ou un fond foncé. */
const ESTIMATE_COLORS = 'border-2 !border-accent bg-white text-ink hover:!bg-accent hover:text-white'

/**
 * Bouton « Estimated price » : dans les bannières (HeroActions) et placé depuis Sanity (29/12/2026 : bloc du même nom, ou
 * réglage de n'importe quelle section). Ouvre la demande de devis, là où se calcule l'estimation (circuit déjà choisi si connu).
 * align : seul sur sa ligne.
 */
export function EstimateButton({ circuitSlug, align, className }: { circuitSlug?: string; align?: keyof typeof ESTIMATE_ALIGN; className?: string }) {
  const locale = useLocale()
  const copy = useCopy('quoteBar')
  const href = `/${locale}/contact?${circuitSlug ? `circuit=${encodeURIComponent(circuitSlug)}` : 'devis=1'}`
  const button = (
    <Link href={href} onClick={(event) => openQuoteHere(event, href)} data-testid="estimate-button" className={`group/estimate ${ESTIMATE_COLORS} ${className || 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2'}`}>
      <Calculator className="h-4 w-4 shrink-0 text-accent group-hover/estimate:text-white" aria-hidden="true" />
      {copy.estimatedPrice}
    </Link>
  )
  return align ? <div className={`flex ${ESTIMATE_ALIGN[align]}`}>{button}</div> : button
}

function PriceChip({ top, main, title, wrap = false, tone, size, href }: { top: string; main: string; title?: string; wrap?: boolean; tone: keyof typeof TONES; size: keyof typeof HEIGHTS; href: string }) {
  return (
    <Link
      href={href}
      onClick={(event) => openQuoteHere(event, href)}
      className={`flex shrink-0 flex-col items-center justify-center rounded-2xl px-2.5 text-center leading-none transition [@media(max-width:369px)]:px-1.5 ${HEIGHTS[size]} ${wrap ? ESTIMATE_COLORS : `border hover:border-accent hover:text-accent ${TONES[tone]}`}`}
      title={title}
      aria-label={title ? `${title}` : `${top} ${main}`}
      data-testid="from-price"
    >
      {top && <span className="text-[0.62rem] font-medium uppercase tracking-wide opacity-75 [@media(max-width:369px)]:text-[0.55rem]">{top}</span>}
      <span className={`font-bold ${wrap ? 'w-min text-xs leading-tight' : 'mt-0.5 whitespace-nowrap text-sm'} [@media(max-width:369px)]:text-[0.7rem]`}>{main}</span>
    </Link>
  )
}
