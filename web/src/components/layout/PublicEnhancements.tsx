'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileText } from 'lucide-react'

const QUOTE_LABEL: Record<string, string> = { fr: 'Demander un devis', en: 'Get a quote', it: 'Chiedi un preventivo' }
// Pages où la barre « Demander un devis » ferait doublon (formulaire déjà là, espace client, suivi d'un devis)
const NO_QUOTE_BAR = /^\/(fr|en|it)\/(contact|devis|compte|my-way)(\/|$)/

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Petites améliorations visuelles du site public, sans effet sur le contenu :
 * - téléphone : barre « Demander un devis » collée en bas (à gauche du bouton WhatsApp), après un peu de défilement ;
 * - barre de lecture fine en haut des pages longues ;
 * - apparition douce des sections au défilement (rien si l'appareil demande de réduire les animations,
 *   et le contenu reste visible si JavaScript ne s'exécute pas).
 */
export function PublicEnhancements({ locale }: { locale: string }) {
  const pathname = usePathname() || ''
  const [scrolled, setScrolled] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [cookieChoiceMade, setCookieChoiceMade] = useState(false)
  // Message « Installer l'application » ouvert : il occupe le bas de l'écran, la barre attend
  const [installOpen, setInstallOpen] = useState(false)

  // Défilement : barre de devis (après 500 px) et barre de lecture (pages d'au moins 3 écrans)
  useEffect(() => {
    setCookieChoiceMade(localStorage.getItem('cookie-consent') !== null)
    const onConsent = () => setCookieChoiceMade(true)
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setScrolled(window.scrollY > 500)
      setInstallOpen(Boolean(document.querySelector('[data-install-prompt]')))
      setProgress(max > window.innerHeight * 2 ? Math.min(1, window.scrollY / max) : null)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('cookie-consent-change', onConsent)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('cookie-consent-change', onConsent)
    }
  }, [pathname])

  // Apparition douce : seules les sections encore sous l'écran sont préparées (rien ne disparaît sous les yeux)
  useEffect(() => {
    if (reducedMotion() || !('IntersectionObserver' in window)) return
    const sections = [...document.querySelectorAll<HTMLElement>('main section')].filter(
      (el) => !el.parentElement?.closest('main section') && el.getBoundingClientRect().top > window.innerHeight,
    )
    if (!sections.length) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          ;(entry.target as HTMLElement).dataset.reveal = 'shown'
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    )
    for (const el of sections) {
      el.dataset.reveal = 'pending'
      observer.observe(el)
    }
    return () => {
      observer.disconnect()
      for (const el of sections) el.dataset.reveal = 'shown'
    }
  }, [pathname])

  const showQuoteBar = scrolled && cookieChoiceMade && !installOpen && !NO_QUOTE_BAR.test(pathname)

  return (
    <>
      {progress !== null && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[120] h-[3px] print:hidden">
          <div className="h-full origin-left bg-accent transition-transform duration-150 ease-out" style={{ transform: `scaleX(${progress})` }} />
        </div>
      )}
      <Link
        href={`/${locale}/contact`}
        aria-hidden={!showQuoteBar}
        tabIndex={showQuoteBar ? 0 : -1}
        className={`btn-accent fixed bottom-5 left-4 right-[5.25rem] z-[105] h-12 justify-center shadow-[0_12px_28px_-12px_rgba(19,48,42,0.6)] transition-all duration-300 md:hidden print:hidden ${
          showQuoteBar ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
        }`}
      >
        <FileText className="h-4 w-4" aria-hidden="true" />
        {QUOTE_LABEL[locale] || QUOTE_LABEL.en}
      </Link>
    </>
  )
}
