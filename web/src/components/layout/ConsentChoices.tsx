'use client'

import { Lock, MapPinOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { CONSENT_CATEGORIES, type Consent, type ConsentCategory } from '@/lib/consent'

/** Cases à cocher des préférences de cookies (bandeau « Personnaliser » et page Préférences). */
export function ConsentChoices({
  value,
  onChange,
  compact = false,
}: {
  value: Consent
  onChange: (next: Consent) => void
  compact?: boolean
}) {
  const t = useTranslations('consent')
  const pad = compact ? 'p-3' : 'p-4'
  const titleKey: Record<ConsentCategory, string> = {
    reviews: 'reviewsTitle',
    maps: 'mapsTitle',
    install: 'installTitle',
    offline: 'offlineTitle',
  }
  const textKey: Record<ConsentCategory, string> = {
    reviews: 'reviewsText',
    maps: 'mapsText',
    install: 'installText',
    offline: 'offlineText',
  }

  return (
    <div className="space-y-2.5">
      <div className={`flex items-start gap-3 rounded-2xl border border-ink/10 bg-white/70 ${pad}`}>
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-ink/80 text-white">
          <Lock className="h-3 w-3" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-ink">
            {t('necessaryTitle')}
            <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-medium text-ink/70">{t('alwaysOn')}</span>
          </p>
          <p className="mt-0.5 text-[13px] leading-snug text-ink/70">{t('necessaryText')}</p>
        </div>
      </div>

      {/* Avis Tripadvisor toujours chargés (choix du 21/12/2026) : plus de case pour eux. */}
      {CONSENT_CATEGORIES.filter((key) => key !== 'reviews').map((key) => {
        const id = `consent-${key}${compact ? '-c' : ''}`
        return (
          <label
            key={key}
            htmlFor={id}
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border bg-white/70 transition-colors ${pad} ${
              value[key] ? 'border-accent/40 bg-white' : 'border-ink/10 hover:border-ink/25'
            }`}
          >
            <input
              id={id}
              type="checkbox"
              checked={value[key]}
              onChange={(e) => onChange({ ...value, [key]: e.target.checked })}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md border-ink/30 accent-[rgb(var(--accent-rgb))]"
            />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">{t(titleKey[key])}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-ink/70">{t(textKey[key])}</span>
            </span>
          </label>
        )
      })}

      <div className={`flex items-start gap-3 rounded-2xl border border-dashed border-ink/15 ${pad}`}>
        <MapPinOff className="mt-0.5 h-5 w-5 shrink-0 text-ink/60" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">{t('permissionsTitle')}</p>
          <p className="mt-0.5 text-[13px] leading-snug text-ink/70">{t('permissionsText')}</p>
        </div>
      </div>
    </div>
  )
}
