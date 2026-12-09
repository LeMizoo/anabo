'use client'

import { MapPinned } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { allowCategory, useConsent } from '@/lib/consent'

/** Carte Google Maps chargée seulement si le visiteur a accepté les cartes d'itinéraire. */
export function ConsentMap({ title, src }: { title: string; src: string }) {
  const t = useTranslations('consent')
  const { ready, consent } = useConsent()

  if (ready && consent?.maps) {
    return (
      <iframe
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="absolute inset-0 h-full w-full border-0"
      />
    )
  }

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[radial-gradient(circle_at_30%_20%,rgb(var(--accent-rgb)/0.10),transparent_60%)] p-4 text-center">
      <MapPinned className="h-6 w-6 text-accent" aria-hidden="true" />
      <p className="max-w-[16rem] text-xs leading-snug text-ink/70">{t('mapBlocked')}</p>
      <button
        type="button"
        onClick={() => allowCategory('maps')}
        className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-ink-soft"
      >
        {t('showMap')}
      </button>
    </div>
  )
}
