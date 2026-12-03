'use client'

import { useState, useEffect } from 'react'
import { Check, X } from 'lucide-react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'

export function CookieBanner() {
  const locale = useLocale()
  const t = useTranslations('cookieBanner')
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // On vérifie si l'utilisateur a déjà fait un choix
    const consent = localStorage.getItem('cookie-consent')
    if (!consent) {
      setIsVisible(true)
    }
    // Choix fait sur la page « Préférences de cookies » : le bandeau se ferme aussitôt.
    const onChange = () => setIsVisible(false)
    window.addEventListener('cookie-consent-change', onChange)
    return () => window.removeEventListener('cookie-consent-change', onChange)
  }, [])

  const handleAccept = () => {
    localStorage.setItem('cookie-consent', 'accepted')
    setIsVisible(false)
    // On recharge la page pour que le widget d'avis (Jotform) puisse s'afficher
    window.location.reload()
  }

  const handleDecline = () => {
    localStorage.setItem('cookie-consent', 'declined')
    setIsVisible(false)
    // Les boutons flottants redescendent aussitôt.
    window.dispatchEvent(new Event('cookie-consent-change'))
  }

  if (!isVisible) return null

  return (
    <div className="fixed inset-x-3 bottom-3 z-[100] rounded-3xl border border-ink/10 bg-cream-light/95 p-4 shadow-[0_20px_50px_-20px_rgba(19,48,42,0.45)] backdrop-blur-md md:inset-x-6 md:bottom-6 md:p-5">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex-1 text-sm text-ink/75">
          <p>
            {t('description')}{' '}
            <Link href={`/${locale}/politique-cookies`} className="font-medium text-accent underline underline-offset-2">
              {t('learnMore')}
            </Link>
          </p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button
            onClick={handleDecline}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-ink/20 px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink md:flex-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            {t('reject')}
          </button>
          
          <button
            onClick={handleAccept}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink-soft md:flex-none"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            {t('accept')}
          </button>
        </div>
      </div>
    </div>
  )
}