import type { Locale } from './i18n'

/**
 * « Quand partir » : TOUS les circuits se font toute l'année (choix de Vonjy, 15/12/2026) ; aucun n'est déconseillé.
 * Chaque circuit a une note climat positive, fondée sur la page « Informations climat et météo » (Côte Est, Hautes Terres,
 * Côte Ouest, Sud) et les précisions de Vonjy (cascade de la Lily, indris, RN7 goudronnée, oiseaux, naissances de lémuriens).
 * Ne rien ajouter qui ne vienne pas de ces sources. `marks` : repères de couleur (YEAR = les deux saisons).
 */
export type CircuitBestSeason = 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'

type L = Record<Locale, string>
type SeasonInfo = { marks: CircuitBestSeason; label: L; why?: L }

const ALL_YEAR: L = { fr: 'Toute l’année', en: 'All year round', it: 'Tutto l’anno' }
const year = (why: L): SeasonInfo => ({ marks: 'YEAR', label: ALL_YEAR, why })

const CIRCUIT_SEASONS: Record<string, SeasonInfo> = {
  // Ampefy et la cascade de la Lily (Hautes Terres)
  'ampefy-et-la-campagne': year({
    fr: 'Hautes Terres au climat tempéré : frais et sec d’avril à octobre ; de novembre à mars, les pluies modérées rendent la cascade de la Lily encore plus spectaculaire.',
    en: 'Temperate Highlands: cool and dry from April to October; from November to March, moderate rains make the Lily waterfall even more spectacular.',
    it: 'Altopiani dal clima temperato: fresco e secco da aprile a ottobre; da novembre a marzo le piogge moderate rendono la cascata della Lily ancora più spettacolare.',
  }),
  // Andasibe et ses lémuriens (forêt pluviale de l'Est)
  'lemuriens-et-circuit-vers-l-est': year({
    fr: 'Forêt pluviale chaude et humide, verdoyante toute l’année ; les indris s’observent en toute saison.',
    en: 'Warm, humid rainforest, green all year round; indris can be seen in every season.',
    it: 'Foresta pluviale calda e umida, verde tutto l’anno; gli indri si osservano in ogni stagione.',
  }),
  // Baobab et Tsingy (Côte Ouest : Morondava, Bekopaka)
  'baobab-et-tsingy': year({
    fr: 'Côte Ouest chaude et ensoleillée, avec peu de pluies tout au long de l’année ; d’avril à octobre, le ciel y est encore plus dégagé.',
    en: 'Hot, sunny West Coast with little rain throughout the year; from April to October, the skies are even clearer.',
    it: 'Costa Ovest calda e soleggiata, con poche piogge durante tutto l’anno; da aprile a ottobre il cielo è ancora più limpido.',
  }),
  // Circuit du Grand Sud (Sud semi-aride, Côte Ouest)
  'voyage-hors-route-et-baobabs': year({
    fr: 'Sud semi-aride et Côte Ouest : chaleur, soleil et très peu de pluies toute l’année.',
    en: 'Semi-arid South and West Coast: heat, sunshine and very little rain all year round.',
    it: 'Sud semi-arido e Costa Ovest: caldo, sole e pochissima pioggia tutto l’anno.',
  }),
  // Circuit nature et faune (Hautes Terres, Est, Sud)
  'circuit-safari-en-voiture': year({
    fr: 'Des Hautes Terres tempérées aux forêts pluviales de l’Est et au Sud ensoleillé : une grande variété de climats, et à partir de septembre, la saison des naissances de lémuriens.',
    en: 'From the temperate Highlands to the eastern rainforests and the sunny South: a great variety of climates, and from September, the lemur birth season.',
    it: 'Dagli Altopiani temperati alle foreste pluviali dell’Est e al Sud soleggiato: una grande varietà di climi e, da settembre, la stagione delle nascite dei lemuri.',
  }),
  // Côte Est et lémuriens (Côte Est, Sainte-Marie)
  'cote-est-et-lemuriens': year({
    fr: 'Climat tropical chaud toute l’année ; les pluies, plus fréquentes de décembre à mars, entretiennent des forêts luxuriantes.',
    en: 'Warm tropical climate all year round; the rains, more frequent from December to March, keep the forests lush.',
    it: 'Clima tropicale caldo tutto l’anno; le piogge, più frequenti da dicembre a marzo, mantengono le foreste rigogliose.',
  }),
  // Madagascar Sud et RN7 (Hautes Terres, Est, Sud)
  'sud-et-rn7': year({
    fr: 'La RN7 est goudronnée, praticable toute l’année : Hautes Terres fraîches et sèches d’avril à octobre, Sud chaud et ensoleillé en toute saison.',
    en: 'The RN7 is paved and can be driven all year: cool, dry Highlands from April to October, a hot and sunny South in every season.',
    it: 'La RN7 è asfaltata e percorribile tutto l’anno: Altopiani freschi e secchi da aprile a ottobre, Sud caldo e soleggiato in ogni stagione.',
  }),
  // Nord de Madagascar et Nosy Be (régions non décrites par la page climat : seulement le départ)
  'circuit-nord-et-nosibe': year({
    fr: 'Départ des Hautes Terres au climat tempéré, puis cap au nord vers les plages et les îles.',
    en: 'Departure from the temperate Highlands, then north to the beaches and islands.',
    it: 'Partenza dagli Altopiani dal clima temperato, poi rotta a nord verso spiagge e isole.',
  }),
  'birding-tour': year({
    fr: 'Les espèces endémiques sont présentes toute l’année ; d’août à décembre, la saison de reproduction rend les oiseaux encore plus actifs.',
    en: 'Endemic species are present all year round; from August to December, the breeding season makes the birds even more active.',
    it: 'Le specie endemiche sono presenti tutto l’anno; da agosto a dicembre la stagione della riproduzione rende gli uccelli ancora più attivi.',
  }),
  // Train Manakara (Hautes Terres → Côte Est)
  'train-manakara': year({
    fr: 'Des Hautes Terres tempérées à la côte Est, chaude toute l’année ; les pluies y sont plus fréquentes de décembre à mars.',
    en: 'From the temperate Highlands to the East Coast, warm all year round; rain is more frequent there from December to March.',
    it: 'Dagli Altopiani temperati alla costa Est, calda tutto l’anno; lì le piogge sono più frequenti da dicembre a marzo.',
  }),
}

export function isKnownCircuitSlug(slug: string) {
  return slug in CIRCUIT_SEASONS
}

export function circuitBestSeason(slug: string): CircuitBestSeason {
  return CIRCUIT_SEASONS[slug]?.marks ?? 'YEAR'
}

const TITLES: Record<Locale, { title: string; note: string }> = {
  fr: { title: 'Quand partir', note: 'Tous mes circuits se font toute l’année ; sur chaque circuit, je vous décris le climat selon la saison.' },
  en: { title: 'When to go', note: 'All my tours run all year round; on each tour, I describe the climate season by season.' },
  it: { title: 'Quando partire', note: 'Tutti i miei circuiti si fanno tutto l’anno; su ogni circuito ti descrivo il clima stagione per stagione.' },
}

/** Titre du repère et phrase d'explication au-dessus des cartes. */
export function circuitSeasonTexts(locale: Locale) {
  return TITLES[locale] ?? TITLES.fr
}

/** Période conseillée d'un circuit : repères, libellé et raison (facultative). */
export function circuitSeasonInfo(slug: string, locale: Locale) {
  const info = CIRCUIT_SEASONS[slug]
  const lang = (['fr', 'en', 'it'] as const).includes(locale) ? locale : 'fr'
  return { marks: info?.marks ?? ('YEAR' as CircuitBestSeason), label: (info?.label ?? ALL_YEAR)[lang], why: info?.why?.[lang] }
}

/** Pastille prête pour une carte de circuit. */
export function circuitSeasonBadge(slug: string, locale: Locale) {
  const info = circuitSeasonInfo(slug, locale)
  const sep = locale === 'fr' ? ' : ' : ': '
  return { season: info.marks, label: info.label, title: `${circuitSeasonTexts(locale).title}${sep}${info.label}${info.why ? ` — ${info.why}` : ''}` }
}
