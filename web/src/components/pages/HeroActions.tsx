'use client'

import Link from 'next/link'
import { Car, Route } from 'lucide-react'
import { EstimateButton } from '@/components/ui/FromPrice'
import { WHATSAPP_COLORS, WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { BOOK_PATH } from '@/lib/book-label'
import { OFFICIAL_CONTACT, whatsappHref } from '@/lib/contact'
import { useCopy } from '@/lib/use-copy'

const BASE = 'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-3 py-2 text-center text-sm font-semibold leading-tight transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 sm:px-5 [@media(max-width:369px)]:text-[0.8rem]'

/**
 * Les quatre boutons de toutes les bannières (demande du 29/12/2026), toujours dans cet ordre et en anglais dans les
 * trois langues : Car pricing, Estimated price, Create my trip, WhatsApp me. Une couleur par rôle pour les repérer
 * d'un coup d'œil ; deux par ligne sur tous les écrans.
 */
export function HeroActions({ locale, circuitSlug }: { locale: string; circuitSlug?: string }) {
  const hero = useCopy('heroSection')
  const contact = useCopy('contactMe')
  return (
    <div className="mt-9 grid w-full max-w-md grid-cols-2 gap-2.5 sm:gap-3" data-testid="hero-actions">
      <Link href={`/${locale}#tarifs-voitures`} className={`${BASE} border border-white/70 text-white backdrop-blur-sm hover:!bg-white hover:text-ink lg:border-ink/40 lg:text-ink lg:backdrop-blur-none lg:hover:!bg-ink lg:hover:text-white`}>
        <Car className="h-4 w-4 shrink-0" aria-hidden="true" />
        {hero.carPricing}
      </Link>
      <EstimateButton circuitSlug={circuitSlug} className={BASE} />
      <Link href={`/${locale}${BOOK_PATH}`} className={`${BASE} bg-accent text-white shadow-[0_12px_30px_-10px_rgb(var(--accent-rgb)/0.7)] hover:bg-accent-hover`}>
        <Route className="h-4 w-4 shrink-0" aria-hidden="true" />
        {hero.createTrip}
      </Link>
      <a href={`${whatsappHref(OFFICIAL_CONTACT.whatsapp)}?text=${encodeURIComponent(contact.hello)}`} target="_blank" rel="noopener noreferrer" className={`${BASE} ${WHATSAPP_COLORS}`}>
        <WhatsAppIcon className="h-5 w-5 shrink-0" />
        {contact.whatsapp}
      </a>
    </div>
  )
}
