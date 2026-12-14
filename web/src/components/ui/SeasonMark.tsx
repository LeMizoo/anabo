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

/** Repères de la meilleure saison d'un circuit : une couleur, ou les deux (la saison des pluies estompée si la sèche est idéale). */
export function CircuitSeasonMarks({ season, className = '' }: { season: 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center gap-0.5 align-middle ${className}`}>
      {season !== 'RAINY' && <SeasonMark season="DRY" className="!w-3.5" />}
      {season !== 'DRY' && <SeasonMark season="RAINY" className={`!w-3.5 ${season === 'YEAR_DRY' ? 'opacity-40' : ''}`} />}
    </span>
  )
}
