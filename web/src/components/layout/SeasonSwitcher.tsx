'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { SEASON_STORAGE_KEY } from '@/lib/season'

// Quatre couleurs pour les quatre saisons de Madagascar, dans l'ordre de l'année.
// « terre » est la couleur d'origine du site (aucun attribut sur <html>).

const seasons = [
  { id: 'flamboyant', labelKey: 'seasonFlamboyant', color: 'rgb(184 38 63)' },
  { id: 'rizieres', labelKey: 'seasonRizieres', color: 'rgb(47 125 60)' },
  { id: 'terre', labelKey: 'seasonTerre', color: 'rgb(210 84 15)' },
  { id: 'jacaranda', labelKey: 'seasonJacaranda', color: 'rgb(122 79 176)' },
] as const

const isSeason = (value: string | undefined): value is SeasonId => seasons.some((item) => item.id === value)

type SeasonId = (typeof seasons)[number]['id']

export function SeasonSwitcher({ className }: { className?: string }) {
  const t = useTranslations('nav')
  const [season, setSeason] = useState<SeasonId>('terre')

  useEffect(() => {
    const current = document.documentElement.dataset.season
    if (isSeason(current)) setSeason(current)
  }, [])

  const choose = (id: SeasonId) => {
    setSeason(id)
    if (id === 'terre') delete document.documentElement.dataset.season
    else document.documentElement.dataset.season = id
    try {
      localStorage.setItem(SEASON_STORAGE_KEY, id)
    } catch {
      // Stockage indisponible (navigation privée) : le choix vaut pour la page en cours.
    }
  }

  return (
    <div role="radiogroup" aria-label={t('seasonLabel')} className={cn('flex w-full items-center justify-between px-1.5', className)}>
      {seasons.map((item) => {
        const active = season === item.id
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={t(item.labelKey)}
            title={t(item.labelKey)}
            onClick={() => choose(item.id)}
            className="flex h-5 w-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span
              aria-hidden="true"
              className={cn(
                'block h-3 w-3 rounded-full shadow-sm transition-transform duration-200 hover:scale-125',
                active && 'scale-110 ring-2 ring-offset-2 ring-offset-cream-light dark:ring-offset-gray-900',
              )}
              style={{ backgroundColor: item.color, ['--tw-ring-color' as string]: item.color }}
            />
          </button>
        )
      })}
    </div>
  )
}
