import { SEASON_COLORS } from '@/lib/season'

/** Petit rectangle arrondi à la couleur de la saison (orange : saison sèche, vert tropical : saison des pluies). */
export function SeasonMark({ season, className = '' }: { season: 'DRY' | 'RAINY'; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2.5 w-5 shrink-0 rounded-[3px] align-middle ${className}`}
      style={{ backgroundColor: SEASON_COLORS[season] }}
    />
  )
}
