'use client'

import { useEffect, useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { SEASON_COLORS, SEASON_STORAGE_KEY, currentSeason } from '@/lib/season'

// Deux saisons : saison sèche (haute saison, orange d'origine, aucun attribut sur <html>) et saison des pluies.
const seasons = [
  { id: 'seche', labelKey: 'seasonDry', color: SEASON_COLORS.DRY },
  { id: 'pluies', labelKey: 'seasonRainy', color: SEASON_COLORS.RAINY },
] as const

const isSeason = (value: string | undefined): value is SeasonId => seasons.some((item) => item.id === value)

type SeasonId = (typeof seasons)[number]['id']

export function SeasonSwitcher({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  const t = useTranslations('nav')
  const [season, setSeason] = useState<SeasonId>('seche')

  useEffect(() => {
    const current = document.documentElement.dataset.season
    if (isSeason(current)) setSeason(current)
  }, [])

  const choose = (id: SeasonId) => {
    setSeason(id)
    if (id === 'seche') delete document.documentElement.dataset.season
    else document.documentElement.dataset.season = id
    try {
      // Choix mémorisé jusqu'au changement de saison à Madagascar (voir seasonInitScript)
      localStorage.setItem(SEASON_STORAGE_KEY, `${id}:${currentSeason().period}`)
    } catch {
      // Stockage indisponible (navigation privée) : le choix vaut pour la page en cours.
    }
  }

  return (
    <div role="radiogroup" aria-label={t('seasonLabel')} className={cn('flex w-full items-center gap-1.5 px-0.5', className)}>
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
            className="flex h-5 min-w-0 flex-1 items-center justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span
              aria-hidden="true"
              className={cn(
                'block h-2 w-full rounded-[3px] shadow-sm transition-transform duration-200 hover:scale-105',
                active && (onDark ? 'ring-2 ring-offset-2 ring-offset-ink' : 'ring-2 ring-offset-2 ring-offset-cream-light dark:ring-offset-gray-900'),
              )}
              style={{ backgroundColor: item.color, ['--tw-ring-color' as string]: item.color }}
            />
          </button>
        )
      })}
    </div>
  )
}
