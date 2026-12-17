'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Smartphone, Trash2 } from 'lucide-react'
import { GUEST_CART_EVENT, readGuestCart, removeFromGuestCart, type GuestCartItem } from '@/lib/guest-cart'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { QuoteRow } from '@/components/ui/QuoteRow'

const COPY = {
  fr: {
    remove: 'Retirer',
    quote: 'Demander un devis pour ces circuits',
    device: 'Ces circuits sont enregistrés sur cet appareil. Connectez-vous avec Google pour les retrouver sur tous vos appareils.',
  },
  en: {
    remove: 'Remove',
    quote: 'Request a quote for these tours',
    device: 'These tours are saved on this device. Sign in with Google to find them on all your devices.',
  },
  it: {
    remove: 'Rimuovi',
    quote: 'Richiedete un preventivo per questi circuiti',
    device: 'Questi circuiti sono salvati su questo dispositivo. Accedete con Google per ritrovarli su tutti i vostri dispositivi.',
  },
}

/** Panier My Way d'un visiteur non connecté (circuits gardés dans le navigateur). N'affiche rien s'il est vide. */
export function GuestMyWayCart({ locale }: { locale: 'fr' | 'en' | 'it' }) {
  const [items, setItems] = useState<GuestCartItem[]>([])
  const copy = COPY[locale]

  useEffect(() => {
    const sync = () => setItems(readGuestCart())
    sync()
    window.addEventListener(GUEST_CART_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(GUEST_CART_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  if (items.length === 0) return null

  const quoteHref = `/${locale}/contact?circuits=${encodeURIComponent(items.map((item) => item.circuitSlug).join(','))}`

  return (
    <div className="mt-8" data-testid="guest-cart">
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.circuitSlug} className="flex items-center justify-between gap-4 rounded-xl border border-ink/10 bg-white p-4 shadow-sm">
            <Link href={`/${locale}/${item.circuitSlug}`} className="font-medium text-[#13302A] underline-offset-4 hover:underline">
              {item.circuitTitle}
            </Link>
            <button
              type="button"
              onClick={() => removeFromGuestCart(item.circuitSlug)}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink/70 transition hover:bg-red-50 hover:text-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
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
      <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-ink/70">
        <Smartphone aria-hidden="true" className="mt-1 h-4 w-4 shrink-0" />
        {copy.device}
      </p>
    </div>
  )
}
