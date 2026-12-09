'use client'

import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { ConsentChoices } from '@/components/layout/ConsentChoices'
import { ALL_ACCEPTED, ALL_REFUSED, DEFAULT_CONSENT, readConsent, writeConsent, type Consent } from '@/lib/consent'

export function CookiePreferences() {
  const t = useTranslations('consent')
  const [draft, setDraft] = useState<Consent>(DEFAULT_CONSENT)
  const [hasChoice, setHasChoice] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = readConsent()
    if (stored) {
      setDraft(stored)
      setHasChoice(true)
    }
  }, [])

  const save = (consent: Consent) => {
    writeConsent(consent)
    setDraft(consent)
    setHasChoice(true)
    setSaved(true)
  }

  return (
    <div className="mt-6 rounded-3xl border border-ink/10 bg-cream-light p-4 sm:p-6">
      <p className="mb-4 text-sm font-medium text-ink" aria-live="polite">
        {saved ? t('saved') : hasChoice ? t('current') : t('unset')}
      </p>
      <ConsentChoices
        value={draft}
        onChange={(next) => {
          setDraft(next)
          setSaved(false)
        }}
      />
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => save(draft)} className="btn-accent">
          <Check className="h-4 w-4" aria-hidden="true" />
          {t('save')}
        </button>
        <button type="button" onClick={() => save(ALL_ACCEPTED)} className="btn-outline">
          {t('acceptAll')}
        </button>
        <button type="button" onClick={() => save(ALL_REFUSED)} className="btn-outline">
          <X className="h-4 w-4" aria-hidden="true" />
          {t('rejectAll')}
        </button>
      </div>
    </div>
  )
}
