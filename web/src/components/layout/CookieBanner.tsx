'use client'

import { useState, useEffect } from 'react'
import { Check, SlidersHorizontal, X } from 'lucide-react'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import { ConsentChoices } from './ConsentChoices'
import { ALL_ACCEPTED, ALL_REFUSED, CONSENT_EVENT, DEFAULT_CONSENT, readConsent, writeConsent, type Consent } from '@/lib/consent'

export function CookieBanner() {
  const locale = useLocale()
  const t = useTranslations('cookieBanner')
  const c = useTranslations('consent')
  const [isVisible, setIsVisible] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const [draft, setDraft] = useState<Consent>(DEFAULT_CONSENT)

  useEffect(() => {
    // Le bandeau ne s'affiche que si aucun choix n'est enregistré sur cet appareil.
    if (!readConsent()) setIsVisible(true)
    // Choix fait ailleurs (page Préférences, bouton « Afficher la carte »…) : le bandeau se ferme.
    const onChange = () => setIsVisible(false)
    window.addEventListener(CONSENT_EVENT, onChange)
    return () => window.removeEventListener(CONSENT_EVENT, onChange)
  }, [])

  const save = (consent: Consent) => {
    setIsVisible(false)
    writeConsent(consent)
  }

  if (!isVisible) return null

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={c('dialogLabel')}
      data-cookie-banner=""
      className="fixed inset-x-3 bottom-3 z-[100] max-h-[calc(100svh-1.5rem)] overflow-y-auto overscroll-contain rounded-3xl border border-ink/10 bg-cream-light/95 p-4 shadow-[0_20px_50px_-20px_rgba(19,48,42,0.45)] backdrop-blur-md md:inset-x-6 md:bottom-6 md:p-5"
    >
      <div className={`mx-auto ${customizing ? 'max-w-2xl' : 'max-w-7xl'}`}>
        <div className={`flex flex-col items-center justify-between gap-4 ${customizing ? '' : 'md:flex-row'}`}>
          <div className="flex-1 text-sm text-ink/75">
            <p>
              {t('description')}{' '}
              <Link href={`/${locale}/politique-cookies`} className="font-medium text-accent underline underline-offset-2">
                {t('learnMore')}
              </Link>
            </p>
          </div>
          {!customizing ? (
            <div className="grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-ink underline-offset-2 transition-colors hover:text-accent hover:underline sm:order-first"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                {c('customize')}
              </button>
              <button
                type="button"
                onClick={() => save(ALL_REFUSED)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t('reject')}
              </button>
              <button
                type="button"
                onClick={() => save(ALL_ACCEPTED)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink-soft"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('accept')}
              </button>
            </div>
          ) : null}
        </div>

        {customizing ? (
          <div className="mt-4">
            <ConsentChoices value={draft} onChange={setDraft} compact />
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => save(ALL_REFUSED)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {t('reject')}
              </button>
              <button
                type="button"
                onClick={() => save(ALL_ACCEPTED)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {t('accept')}
              </button>
              <button
                type="button"
                onClick={() => save(draft)}
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-ink-soft"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                {c('save')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
