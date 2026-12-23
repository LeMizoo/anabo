'use client'

import { createContext, useContext, type ReactNode } from 'react'
import Link from 'next/link'
import { useLocale } from 'next-intl'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'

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
  if (custom) return <PriceChip top={custom.top} main={custom.main} title={custom.title} tone={tone} size={size} href={link} />
  // Explicitement null (escapades) : pas de case. Prix inconnu : la case « Estimation » ouvre quand même la demande.
  if (price === null) return null
  if (!value) return <PriceChip top="" main={copy.priceEstimate} title={copy.priceEstimate} tone={tone} size={size} href={link} />
  const amount = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { style: 'currency', currency: value.currency, maximumFractionDigits: 0 }).format(value.total)
  return <PriceChip top={copy.priceFrom} main={amount} title={fill(copy.priceTitle, { amount })} tone={tone} size={size} href={link} />
}

/** Texte libre de la case prix, ex. tarif d'un véhicule : { top: « / jour », main: « 60 € » }. */
export type PriceText = { top: string; main: string; title?: string }

function PriceChip({ top, main, title, tone, size, href }: PriceText & { tone: keyof typeof TONES; size: keyof typeof HEIGHTS; href: string }) {
  return (
    <Link
      href={href}
      onClick={(event) => {
        // Déjà sur la page de la demande : l'ouvrir sans recharger
        const url = new URL(href, window.location.origin)
        if (url.pathname !== window.location.pathname) return
        event.preventDefault()
        window.dispatchEvent(new CustomEvent(OPEN_QUOTE_EVENT, { detail: { circuit: url.searchParams.get('circuit') || undefined } }))
      }}
      className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-2.5 text-center leading-none transition hover:border-accent hover:text-accent [@media(max-width:369px)]:px-1.5 ${HEIGHTS[size]} ${TONES[tone]}`}
      title={title}
      aria-label={title ? `${title}` : `${top} ${main}`}
      data-testid="from-price"
    >
      {top && <span className="text-[0.62rem] font-medium uppercase tracking-wide opacity-75 [@media(max-width:369px)]:text-[0.55rem]">{top}</span>}
      <span className="mt-0.5 whitespace-nowrap text-sm font-bold [@media(max-width:369px)]:text-[0.7rem]">{main}</span>
    </Link>
  )
}
