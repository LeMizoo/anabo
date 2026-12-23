'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useLocale } from 'next-intl'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'

export type FromPriceValue = { total: number; currency: string } | null

const FromPriceContext = createContext<FromPriceValue>(null)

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
export function FromPriceTag({ price, tone = 'dark', size = 'lg' }: { price?: FromPriceValue; tone?: keyof typeof TONES; size?: keyof typeof HEIGHTS }) {
  const sitePrice = useContext(FromPriceContext)
  const locale = useLocale()
  const copy = useCopy('quoteBar')
  const value = price === undefined ? sitePrice : price
  if (!value) return null
  const amount = new Intl.NumberFormat(locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR', { style: 'currency', currency: value.currency, maximumFractionDigits: 0 }).format(value.total)
  return (
    <span
      className={`flex shrink-0 flex-col items-center justify-center rounded-2xl border px-2.5 text-center leading-none [@media(max-width:369px)]:px-1.5 ${HEIGHTS[size]} ${TONES[tone]}`}
      title={fill(copy.priceTitle, { amount })}
      data-testid="from-price"
    >
      <span className="text-[0.62rem] font-medium uppercase tracking-wide opacity-75 [@media(max-width:369px)]:text-[0.55rem]">{copy.priceFrom}</span>
      <span className="mt-0.5 whitespace-nowrap text-sm font-bold [@media(max-width:369px)]:text-[0.7rem]">{amount}</span>
    </span>
  )
}
