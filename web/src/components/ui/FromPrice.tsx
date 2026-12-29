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

const HEIGHTS = { sm: 'h-10', md: 'h-11', lg: 'h-12' } as const

/**
 * Case « Estimated price » collée au bouton « Réserver mon voyage » (29/12/2026 : remplace « Dès 443 € » partout).
 * Le montant reste dans l'infobulle et pour les lecteurs d'écran.
 * price : prix d'un circuit précis ; sans prix, celui du site ; null (escapades) = pas de case.
 */
export function FromPriceTag({ price, size = 'lg', custom, href }: { price?: FromPriceValue; size?: keyof typeof HEIGHTS; custom?: PriceText | null; href?: string }) {
  const sitePrice = useContext(FromPriceContext)
  const locale = useLocale()
  const copy = useCopy('quoteBar')
  if (price === null && !custom) return null
  const value = price === undefined ? sitePrice : price
  const amount = value && new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { style: 'currency', currency: value.currency, maximumFractionDigits: 0 }).format(value.total)
  const detail = custom?.title || (amount ? fill(copy.priceTitle, { amount }) : '')
  // Signet : la case ouvre directement la demande de devis, là où se trouve l'estimation
  return <PriceChip label={copy.estimatedPrice} title={detail ? `${copy.estimatedPrice} · ${detail}` : copy.estimatedPrice} size={size} href={href || `/${locale}/contact?devis=1`} />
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

function PriceChip({ label, title, size, href }: { label: string; title: string; size: keyof typeof HEIGHTS; href: string }) {
  return (
    <Link
      href={href}
      onClick={(event) => openQuoteHere(event, href)}
      className={`flex shrink-0 items-center justify-center rounded-2xl px-2.5 text-center transition [@media(max-width:369px)]:px-1.5 ${HEIGHTS[size]} ${ESTIMATE_COLORS}`}
      title={title}
      aria-label={title}
      data-testid="from-price"
    >
      <span className="w-min text-xs font-bold leading-tight [@media(max-width:369px)]:text-[0.7rem]">{label}</span>
    </Link>
  )
}
