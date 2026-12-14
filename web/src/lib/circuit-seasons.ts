import type { Locale } from './i18n'

/**
 * Meilleure saison de chaque circuit (choix de Vonjy, décembre 2026).
 * DRY : saison sèche (avril à octobre) ; RAINY : saison des pluies (novembre à mars) ;
 * YEAR_DRY : toute l'année, idéal en saison sèche ; YEAR : toute l'année (sèche et pluies).
 * Un circuit absent de la liste est proposé toute l'année.
 */
export type CircuitBestSeason = 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'

const CIRCUIT_SEASONS: Record<string, CircuitBestSeason> = {
  'voyage-hors-route-et-baobabs': 'DRY', // Circuit du Grand Sud
  'sud-et-rn7': 'RAINY',
  'cote-est-et-lemuriens': 'RAINY',
  'circuit-safari-en-voiture': 'RAINY', // Circuit nature et faune
  'baobab-et-tsingy': 'YEAR_DRY',
  'circuit-nord-et-nosibe': 'YEAR_DRY',
}

/** Circuits publiés (pages « circuit » de Sanity) : seuls ceux-ci reçoivent une pastille hors de la liste des circuits. */
const CIRCUIT_SLUGS = new Set([
  ...Object.keys(CIRCUIT_SEASONS),
  'ampefy-et-la-campagne',
  'lemuriens-et-circuit-vers-l-est',
  'train-manakara',
  'birding-tour',
])

export function isKnownCircuitSlug(slug: string) {
  return CIRCUIT_SLUGS.has(slug)
}

export function circuitBestSeason(slug: string): CircuitBestSeason {
  return CIRCUIT_SEASONS[slug] ?? 'YEAR'
}

/** Libellés : court (pastille des cartes) et complet (repères de la page circuit, infobulle). */
const LABELS: Record<Locale, { title: string; short: Record<CircuitBestSeason, string>; full: Record<CircuitBestSeason, string> }> = {
  fr: {
    title: 'Meilleure saison',
    short: { DRY: 'Saison sèche', RAINY: 'Saison des pluies', YEAR_DRY: 'Toute l’année', YEAR: 'Toute l’année' },
    full: {
      DRY: 'Saison sèche (avril à octobre)',
      RAINY: 'Saison des pluies (novembre à mars)',
      YEAR_DRY: 'Toute l’année, idéal en saison sèche (avril à octobre)',
      YEAR: 'Toute l’année (saison sèche et saison des pluies)',
    },
  },
  en: {
    title: 'Best season',
    short: { DRY: 'Dry season', RAINY: 'Rainy season', YEAR_DRY: 'All year', YEAR: 'All year' },
    full: {
      DRY: 'Dry season (April to October)',
      RAINY: 'Rainy season (November to March)',
      YEAR_DRY: 'All year, best in the dry season (April to October)',
      YEAR: 'All year (dry and rainy seasons)',
    },
  },
  it: {
    title: 'Stagione migliore',
    short: { DRY: 'Stagione secca', RAINY: 'Stagione delle piogge', YEAR_DRY: 'Tutto l’anno', YEAR: 'Tutto l’anno' },
    full: {
      DRY: 'Stagione secca (da aprile a ottobre)',
      RAINY: 'Stagione delle piogge (da novembre a marzo)',
      YEAR_DRY: 'Tutto l’anno, ideale nella stagione secca (da aprile a ottobre)',
      YEAR: 'Tutto l’anno (stagione secca e stagione delle piogge)',
    },
  },
}

export function circuitSeasonLabels(locale: Locale) {
  return LABELS[locale] ?? LABELS.fr
}

/** Pastille prête pour une carte de circuit. */
export function circuitSeasonBadge(slug: string, locale: Locale) {
  const season = circuitBestSeason(slug)
  const labels = circuitSeasonLabels(locale)
  return { season, label: labels.short[season], title: `${labels.title}${locale === 'fr' ? ' : ' : ': '}${labels.full[season]}` }
}
