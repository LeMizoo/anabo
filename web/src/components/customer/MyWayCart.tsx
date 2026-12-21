'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { clearGuestCart, readGuestCart } from '@/lib/guest-cart'
import { FileDown, Trash2 } from 'lucide-react'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { useCopy } from '@/lib/use-copy'

export type MyWayItem = {
  circuitSlug: string
  circuitTitle: string
}

type Props = {
  items: MyWayItem[]
  locale: 'fr' | 'en' | 'it'
}


export function MyWayCart({ items: initialItems, locale }: Props) {
  const [items, setItems] = useState(initialItems)
  const [error, setError] = useState('')
  const copy = useCopy('myWayCart')

  // Première visite après connexion : les circuits ajoutés sans compte rejoignent le panier du compte.
  useEffect(() => {
    const guest = readGuestCart().filter((item) => !initialItems.some((existing) => existing.circuitSlug === item.circuitSlug))
    if (guest.length === 0) {
      clearGuestCart()
      return
    }
    let active = true
    void (async () => {
      const added: MyWayItem[] = []
      for (const item of guest) {
        try {
          const response = await fetch('/api/client/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: item.circuitSlug, locale }),
          })
          if (response.ok) added.push(item)
        } catch (cause) {
          console.error('[my-way] Could not transfer guest circuit:', cause)
        }
      }
      clearGuestCart()
      if (active && added.length) setItems((current) => [...current, ...added.filter((item) => !current.some((c) => c.circuitSlug === item.circuitSlug))])
    })()
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const remove = async (slug: string) => {
    setError('')
    try {
      const response = await fetch(`/api/client/cart/${encodeURIComponent(slug)}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Cart request failed')
      setItems((current) => current.filter((item) => item.circuitSlug !== slug))
    } catch (cause) {
      console.error('[my-way] Could not remove circuit:', cause)
      setError(copy.error)
    }
  }

  const quoteHref = `/${locale}/contact?circuits=${encodeURIComponent(items.map((item) => item.circuitSlug).join(','))}`

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-ink/10 bg-white p-7 text-center shadow-sm">
        <p className="text-ink/70">{copy.empty}</p>
        <Link href={`/${locale}/tour-ideas`} className="btn-ink mt-5 inline-flex"><LinkIcon href="/tour-ideas" />{copy.explore}</Link>
      </div>
    )
  }

  return (
    <div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.circuitSlug} className="flex items-center justify-between gap-4 rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
            <Link href={`/${locale}/${item.circuitSlug}`} className="font-medium text-[#13302A] underline-offset-4 hover:underline">
              {item.circuitTitle}
            </Link>
            {/* Fiche PDF du circuit : réservée aux comptes My Way (ce panier est celui d'un client connecté) */}
            <a
              href={`/api/fiche-circuit?circuit=${encodeURIComponent(item.circuitSlug)}&lang=${locale}&telecharger=1`}
              rel="nofollow"
              className="ml-auto inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink/70 transition hover:bg-cream hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <FileDown aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">{copy.sheet}</span>
            </a>
            <button type="button" onClick={() => void remove(item.circuitSlug)} className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink/70 transition hover:bg-red-50 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only sm:not-sr-only">{copy.remove}</span>
            </button>
          </li>
        ))}
      </ul>
      <QuoteRow locale={locale} className="mt-6">
        <Link href={quoteHref} className="btn-accent min-w-0 flex-1 sm:flex-initial">
          <LinkIcon href={quoteHref} />
          {copy.quote}
        </Link>
      </QuoteRow>
    </div>
  )
}
