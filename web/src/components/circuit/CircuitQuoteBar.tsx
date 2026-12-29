'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { FromPriceTag, type FromPriceValue } from '@/components/ui/FromPrice'
import { BOOK_PATH } from '@/lib/book-label'

type Props = {
  href: string
  title: string
  detail?: string
  cta: string
  /** Libellé court du bouton en mobile (« Réserver ») */
  ctaShort?: string
  hint: string
  /** Prix « dès » du circuit, collé au bouton ; sans valeur, celui du site */
  price?: FromPriceValue
}

/** Barre de demande de devis : apparaît une fois le hero dépassé, disparaît près du pied de page. */
export function CircuitQuoteBar({ href, title, detail, cta, ctaShort, hint, price }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => {
      const footer = document.querySelector('footer')
      const nearFooter = footer ? footer.getBoundingClientRect().top < window.innerHeight - 40 : false
      setVisible(window.scrollY > window.innerHeight * 0.7 && !nearFooter)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div
      data-circuit-quote-bar
      aria-hidden={!visible}
      className={`fixed bottom-4 left-3 right-20 z-40 transition-all duration-500 ease-out sm:left-1/2 sm:right-auto sm:w-[min(40rem,calc(100vw-10rem))] sm:-translate-x-1/2 md:bottom-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none invisible translate-y-6 opacity-0'
      }`}
    >
      <div className="flex items-center gap-3 rounded-full bg-ink/95 py-2 pl-5 pr-2 [@media(max-width:767px)]:gap-2 [@media(max-width:767px)]:pl-2 text-white shadow-[0_20px_50px_-15px_rgba(19,48,42,0.7)] backdrop-blur-md">
        {/* Moins de 768 px : titre masqué (29/12/2026 : à 400–430 px, la barre débordait sous le bouton WhatsApp), la place va au bouton de devis */}
        <div className="min-w-0 flex-1 [@media(max-width:767px)]:hidden">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="hidden truncate text-xs text-white/60 sm:block">{detail ? `${detail} · ${hint}` : hint}</p>
        </div>
        {/* Règle d'or : WhatsApp me et Écrivez-moi, « Estimated price » puis « Réserver mon voyage », à la même hauteur (40 px). Très petit téléphone : l’e-mail reste dans la page et le menu flottant */}
        <ContactMeButtons locale={href.split('/')[1] || 'fr'} tone="light" compact size="sm" channels={['whatsapp', 'mail']} className="shrink-0 !flex-nowrap !gap-1.5 sm:!gap-2 [@media(max-width:399px)]:[&>:last-child]:hidden" />
        <FromPriceTag price={price} size="sm" href={href} />
        <Link href={`/${href.split('/')[1] || 'fr'}${BOOK_PATH}`} tabIndex={visible ? 0 : -1} className="btn-accent shrink-0 !px-4 !py-2.5 sm:!px-5 [@media(max-width:767px)]:min-w-0 [@media(max-width:767px)]:flex-1 [@media(max-width:479px)]:!px-2.5 [@media(max-width:479px)]:[&>svg]:hidden">
          <LinkIcon href={BOOK_PATH} label={cta} />
          <span className="hidden sm:inline">{cta}</span>
          <span className="sm:hidden">{ctaShort || cta}</span>
        </Link>
      </div>
    </div>
  )
}
