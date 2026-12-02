'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'

type Props = {
  href: string
  title: string
  detail?: string
  cta: string
  hint: string
}

/** Barre de demande de devis : apparaît une fois le hero dépassé, disparaît près du pied de page. */
export function CircuitQuoteBar({ href, title, detail, cta, hint }: Props) {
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
      aria-hidden={!visible}
      className={`fixed bottom-3 left-3 right-20 z-40 transition-all duration-500 ease-out sm:left-1/2 sm:right-auto sm:w-[min(40rem,calc(100vw-8rem))] sm:-translate-x-1/2 md:bottom-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
    >
      <div className="flex items-center gap-3 rounded-full bg-ink/95 py-2 pl-5 pr-2 text-white shadow-[0_20px_50px_-15px_rgba(19,48,42,0.7)] backdrop-blur-md">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{title}</p>
          <p className="hidden truncate text-xs text-white/60 sm:block">{detail ? `${detail} · ${hint}` : hint}</p>
        </div>
        <ContactMeButtons locale={href.split('/')[1] || 'fr'} tone="light" compact className="hidden shrink-0 flex-nowrap sm:flex" />
        <Link href={href} tabIndex={visible ? 0 : -1} className="btn-accent shrink-0 !px-4 !py-2.5 sm:!px-5">
          <span className="hidden sm:inline">{cta}</span>
          <span className="capitalize sm:hidden">{cta.split(' ').slice(-1)[0]}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}
