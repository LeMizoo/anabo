'use client'

import { useEffect, useState } from 'react'
import { Check, X } from 'lucide-react'

type Copy = {
  accept: string
  reject: string
  statusAccepted: string
  statusDeclined: string
  statusUnset: string
  save: string
}

export function CookiePreferences({ copy }: { copy: Copy }) {
  const [choice, setChoice] = useState<'accepted' | 'declined' | null>(null)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('cookie-consent')
    setChoice(stored === 'accepted' || stored === 'declined' ? stored : null)
  }, [])

  const saveChoice = (value: 'accepted' | 'declined') => {
    localStorage.setItem('cookie-consent', value)
    window.dispatchEvent(new Event('cookie-consent-change'))
    setChoice(value)
    setSaved(true)
  }

  const status =
    choice === 'accepted'
      ? copy.statusAccepted
      : choice === 'declined'
        ? copy.statusDeclined
        : copy.statusUnset

  return (
    <div className="mt-6 rounded-2xl border border-ink/10 bg-cream-light p-5">
      <p className="font-medium text-ink" aria-live="polite">
        {status}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={() => saveChoice('accepted')} className="btn-accent">
          <Check className="h-4 w-4" aria-hidden="true" />
          {copy.accept}
        </button>
        <button type="button" onClick={() => saveChoice('declined')} className="btn-outline">
          <X className="h-4 w-4" aria-hidden="true" />
          {copy.reject}
        </button>
      </div>
      {saved ? (
        <p className="mt-3 text-sm text-ink/70">{copy.save}</p>
      ) : null}
    </div>
  )
}
