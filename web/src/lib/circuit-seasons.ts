import type { Locale } from './i18n'

/**
 * Saison idéale de chaque circuit (préférence de Vonjy, décembre 2026). Tous les circuits se font toute l'année.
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

/**
 * Libellés : court (pastille des cartes) et complet (repères de la page circuit, infobulle).
 * Tous les circuits se font toute l'année : la saison n'est qu'une préférence de Vonjy (« idéal en… »),
 * jamais une période d'ouverture. DRY et YEAR_DRY s'affichent donc de la même façon.
 */
const LABELS: Record<Locale, { title: string; allYearNote: string; short: Record<CircuitBestSeason, string>; full: Record<CircuitBestSeason, string> }> = {
  fr: {
    title: 'Saison idéale',
    allYearNote: 'Tous mes circuits se font toute l’année ; la pastille indique la saison que je préfère pour chacun.',
    short: { DRY: 'Idéal en saison sèche', RAINY: 'Idéal en saison des pluies', YEAR_DRY: 'Idéal en saison sèche', YEAR: 'Idéal toute l’année' },
    full: {
      DRY: 'Toute l’année, idéal en saison sèche (avril à octobre)',
      RAINY: 'Toute l’année, idéal en saison des pluies (novembre à mars)',
      YEAR_DRY: 'Toute l’année, idéal en saison sèche (avril à octobre)',
      YEAR: 'Toute l’année, en saison sèche comme en saison des pluies',
    },
  },
  en: {
    title: 'Ideal season',
    allYearNote: 'All my tours run all year round; the badge shows the season I prefer for each one.',
    short: { DRY: 'Best in the dry season', RAINY: 'Best in the rainy season', YEAR_DRY: 'Best in the dry season', YEAR: 'Great all year' },
    full: {
      DRY: 'All year, best in the dry season (April to October)',
      RAINY: 'All year, best in the rainy season (November to March)',
      YEAR_DRY: 'All year, best in the dry season (April to October)',
      YEAR: 'All year, in the dry and the rainy season alike',
    },
  },
  it: {
    title: 'Stagione ideale',
    allYearNote: 'Tutti i miei circuiti si fanno tutto l’anno; il bollino indica la stagione che preferisco per ciascuno.',
    short: { DRY: 'Ideale nella stagione secca', RAINY: 'Ideale nella stagione delle piogge', YEAR_DRY: 'Ideale nella stagione secca', YEAR: 'Ideale tutto l’anno' },
    full: {
      DRY: 'Tutto l’anno, ideale nella stagione secca (da aprile a ottobre)',
      RAINY: 'Tutto l’anno, ideale nella stagione delle piogge (da novembre a marzo)',
      YEAR_DRY: 'Tutto l’anno, ideale nella stagione secca (da aprile a ottobre)',
      YEAR: 'Tutto l’anno, nella stagione secca come in quella delle piogge',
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
