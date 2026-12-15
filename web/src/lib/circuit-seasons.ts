import type { Locale } from './i18n'

/**
 * Période conseillée de chaque circuit (choix de Vonjy, 15/12/2026), avec sa raison.
 * Les repères de couleur (`marks`) : DRY = saison sèche (avril à octobre) ; RAINY = saison des pluies (novembre à mars) ;
 * YEAR_DRY = toute l'année, surtout en saison sèche (pluies estompées) ; YEAR = les deux saisons ou une période à cheval.
 * Un circuit absent de la liste est présenté « Idéal toute l'année », sans raison.
 */
export type CircuitBestSeason = 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'

type L = Record<Locale, string>
type SeasonInfo = { marks: CircuitBestSeason; label: L; why?: L }

const DRY_LABEL: L = { fr: 'Idéal en saison sèche', en: 'Best in the dry season', it: 'Ideale nella stagione secca' }
const YEAR_LABEL: L = { fr: 'Idéal toute l’année', en: 'Great all year', it: 'Ideale tutto l’anno' }

const CIRCUIT_SEASONS: Record<string, SeasonInfo> = {
  // Ampefy et la cascade de la Lily
  'ampefy-et-la-campagne': {
    marks: 'YEAR',
    label: YEAR_LABEL,
    why: {
      fr: 'Proche d’Antananarivo, et la cascade de la Lily est même plus spectaculaire en saison des pluies.',
      en: 'Close to Antananarivo, and the Lily waterfall is even more spectacular in the rainy season.',
      it: 'Vicino ad Antananarivo, e la cascata della Lily è ancora più spettacolare nella stagione delle piogge.',
    },
  },
  // Andasibe et ses lémuriens
  'lemuriens-et-circuit-vers-l-est': {
    marks: 'YEAR',
    label: YEAR_LABEL,
    why: {
      fr: 'Les indris sont visibles toute l’année ; les sentiers sont juste plus boueux de janvier à mars.',
      en: 'Indris can be seen all year round; the trails are just muddier from January to March.',
      it: 'Gli indri si vedono tutto l’anno; i sentieri sono solo più fangosi da gennaio a marzo.',
    },
  },
  'baobab-et-tsingy': {
    marks: 'DRY',
    label: DRY_LABEL,
    why: {
      fr: 'En saison des pluies, les pistes vers Bekopaka et les Tsingy sont impraticables, voire fermées.',
      en: 'In the rainy season, the tracks to Bekopaka and the Tsingy are impassable, or even closed.',
      it: 'Nella stagione delle piogge le piste verso Bekopaka e gli Tsingy sono impraticabili, se non chiuse.',
    },
  },
  // Circuit du Grand Sud
  'voyage-hors-route-et-baobabs': {
    marks: 'DRY',
    label: DRY_LABEL,
    why: {
      fr: 'Le hors-piste devient impossible sous la pluie.',
      en: 'Off-road driving becomes impossible in the rain.',
      it: 'Il fuoristrada diventa impossibile sotto la pioggia.',
    },
  },
  // Circuit nature et faune
  'circuit-safari-en-voiture': {
    marks: 'DRY',
    label: DRY_LABEL,
    why: {
      fr: 'Pistes praticables, faune plus facile à observer, et naissances de lémuriens à partir de septembre.',
      en: 'Passable tracks, wildlife easier to spot, and lemur births from September.',
      it: 'Piste praticabili, fauna più facile da osservare e nascite dei lemuri da settembre.',
    },
  },
  'cote-est-et-lemuriens': {
    marks: 'YEAR',
    label: { fr: 'Idéal de septembre à décembre', en: 'Best from September to December', it: 'Ideale da settembre a dicembre' },
    why: {
      fr: 'C’est la région la plus arrosée et la plus exposée aux cyclones de janvier à mars : à éviter à cette période.',
      en: 'It is the wettest region and the most exposed to cyclones from January to March: best avoided then.',
      it: 'È la regione più piovosa e più esposta ai cicloni da gennaio a marzo: meglio evitarla in quel periodo.',
    },
  },
  'sud-et-rn7': {
    marks: 'YEAR_DRY',
    label: { fr: 'Toute l’année, surtout d’avril à octobre', en: 'All year, especially April to October', it: 'Tutto l’anno, soprattutto da aprile a ottobre' },
    why: {
      fr: 'La RN7 est goudronnée, donc praticable toute l’année, mais Isalo et Ranomafana sont bien meilleurs en saison sèche.',
      en: 'The RN7 is paved, so it can be driven all year, but Isalo and Ranomafana are much better in the dry season.',
      it: 'La RN7 è asfaltata, quindi percorribile tutto l’anno, ma Isalo e Ranomafana sono molto meglio nella stagione secca.',
    },
  },
  'circuit-nord-et-nosibe': { marks: 'DRY', label: DRY_LABEL },
  'birding-tour': {
    marks: 'YEAR',
    label: { fr: 'Idéal d’août à décembre', en: 'Best from August to December', it: 'Ideale da agosto a dicembre' },
    why: {
      fr: 'Les espèces endémiques sont présentes toute l’année, mais la reproduction et l’activité des oiseaux sont au maximum à cette période.',
      en: 'Endemic species are present all year, but breeding and bird activity peak during this period.',
      it: 'Le specie endemiche sono presenti tutto l’anno, ma la riproduzione e l’attività degli uccelli sono al massimo in questo periodo.',
    },
  },
  'train-manakara': {
    marks: 'DRY',
    label: { fr: 'Idéal d’avril à novembre', en: 'Best from April to November', it: 'Ideale da aprile a novembre' },
    why: {
      fr: 'La ligne FCE est souvent perturbée par les pluies et les cyclones, avec des trains supprimés.',
      en: 'The FCE line is often disrupted by rain and cyclones, with trains cancelled.',
      it: 'La linea FCE è spesso disturbata da piogge e cicloni, con treni soppressi.',
    },
  },
}

export function isKnownCircuitSlug(slug: string) {
  return slug in CIRCUIT_SEASONS
}

export function circuitBestSeason(slug: string): CircuitBestSeason {
  return CIRCUIT_SEASONS[slug]?.marks ?? 'YEAR'
}

const TITLES: Record<Locale, { title: string; note: string }> = {
  fr: { title: 'Saison idéale', note: 'La pastille indique la période que je conseille pour chaque circuit ; sur la page du circuit, je vous explique pourquoi.' },
  en: { title: 'Ideal season', note: 'The badge shows the period I recommend for each tour; on the tour page, I explain why.' },
  it: { title: 'Stagione ideale', note: 'Il bollino indica il periodo che consiglio per ogni circuito; nella pagina del circuito ti spiego perché.' },
}

/** Titre du repère et phrase d'explication au-dessus des cartes. */
export function circuitSeasonTexts(locale: Locale) {
  return TITLES[locale] ?? TITLES.fr
}

/** Période conseillée d'un circuit : repères, libellé et raison (facultative). */
export function circuitSeasonInfo(slug: string, locale: Locale) {
  const info = CIRCUIT_SEASONS[slug]
  const lang = (['fr', 'en', 'it'] as const).includes(locale) ? locale : 'fr'
  return { marks: info?.marks ?? ('YEAR' as CircuitBestSeason), label: (info?.label ?? YEAR_LABEL)[lang], why: info?.why?.[lang] }
}

/** Pastille prête pour une carte de circuit. */
export function circuitSeasonBadge(slug: string, locale: Locale) {
  const info = circuitSeasonInfo(slug, locale)
  const sep = locale === 'fr' ? ' : ' : ': '
  return { season: info.marks, label: info.label, title: `${circuitSeasonTexts(locale).title}${sep}${info.label}${info.why ? ` — ${info.why}` : ''}` }
}
