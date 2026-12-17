import type { Locale } from './i18n'

/**
 * « Quand partir » : TOUS les circuits peuvent se faire toute l'année (choix de Vonjy, 15/12/2026) ; aucun n'est déconseillé.
 * Pas de saison morte (16/12/2026) : chaque libellé donne la période idéale ET un atout de la saison verte (novembre à mars), tiré des notes climat.
 * Chaque circuit a sa période idéale (`label`, libellés de Vonjy) et une note climat positive (`why`), fondée sur la page « Informations climat et météo » (Côte Est, Hautes Terres,
 * Côte Ouest, Sud) et les précisions de Vonjy (cascade de la Lily, indris, RN7 goudronnée, oiseaux, naissances de lémuriens).
 * Ne rien ajouter qui ne vienne pas de ces sources. `marks` : repères de couleur (YEAR = les deux saisons).
 */
export type CircuitBestSeason = 'DRY' | 'RAINY' | 'YEAR_DRY' | 'YEAR'

type L = Record<Locale, string>
type SeasonInfo = { marks: CircuitBestSeason; label: L; why?: L }

const ALL_YEAR: L = { fr: 'Toute l’année', en: 'All year round', it: 'Tutto l’anno' }
const entry = (marks: CircuitBestSeason, label: L, why: L): SeasonInfo => ({ marks, label, why })

const CIRCUIT_SEASONS: Record<string, SeasonInfo> = {
  // Ampefy et la cascade de la Lily (Hautes Terres)
  'ampefy-et-la-campagne': entry('YEAR', { fr: 'Idéal toute l’année, cascade la plus puissante de décembre à mars', en: 'Great all year, the waterfall at its most powerful from December to March', it: 'Ideale tutto l’anno, cascata più potente da dicembre a marzo' }, {
    fr: 'Hautes Terres au climat tempéré : frais et sec d’avril à octobre ; avec les pluies de la saison chaude, la cascade de la Lily est à son plus puissant de décembre à mars.',
    en: 'Temperate Highlands: cool and dry from April to October; with the rains of the warm season, the Lily waterfall is at its most powerful from December to March.',
    it: 'Altopiani dal clima temperato: fresco e secco da aprile a ottobre; con le piogge della stagione calda, la cascata della Lily è al massimo della sua potenza da dicembre a marzo.',
  }),
  // Andasibe et ses lémuriens (forêt pluviale de l'Est)
  'lemuriens-et-circuit-vers-l-est': entry('YEAR', { fr: 'Idéal toute l’année, forêt verdoyante et indris en toute saison', en: 'Great all year, green forest and indris in every season', it: 'Ideale tutto l’anno, foresta verde e indri in ogni stagione' }, {
    fr: 'Forêt pluviale chaude et humide, verdoyante toute l’année ; les indris s’observent en toute saison.',
    en: 'Warm, humid rainforest, green all year round; indris can be seen in every season.',
    it: 'Foresta pluviale calda e umida, verde tutto l’anno; gli indri si osservano in ogni stagione.',
  }),
  // Baobab et Tsingy (Côte Ouest : Morondava, Bekopaka)
  'baobab-et-tsingy': entry('YEAR', { fr: 'Idéal de mai à octobre ; en saison verte, Côte Ouest chaude et peu pluvieuse', en: 'Best from May to October; in the green season, a hot West Coast with little rain', it: 'Ideale da maggio a ottobre; nella stagione verde, Costa Ovest calda e poco piovosa' }, {
    fr: 'Côte Ouest chaude et ensoleillée, avec peu de pluies tout au long de l’année ; de mai à octobre, le ciel y est encore plus dégagé.',
    en: 'Hot, sunny West Coast with little rain throughout the year; from May to October, the skies are even clearer.',
    it: 'Costa Ovest calda e soleggiata, con poche piogge durante tutto l’anno; da maggio a ottobre il cielo è ancora più limpido.',
  }),
  // Circuit du Grand Sud (Sud semi-aride, Côte Ouest)
  'voyage-hors-route-et-baobabs': entry('YEAR', { fr: 'Idéal de mai à octobre ; en saison verte, soleil et très peu de pluies', en: 'Best from May to October; in the green season, sunshine and very little rain', it: 'Ideale da maggio a ottobre; nella stagione verde, sole e pochissima pioggia' }, {
    fr: 'Sud semi-aride et Côte Ouest : chaleur, soleil et très peu de pluies toute l’année.',
    en: 'Semi-arid South and West Coast: heat, sunshine and very little rain all year round.',
    it: 'Sud semi-arido e Costa Ovest: caldo, sole e pochissima pioggia tutto l’anno.',
  }),
  // Circuit nature et faune (Hautes Terres, Est, Sud)
  'circuit-safari-en-voiture': entry('YEAR', { fr: 'Idéal de mai à novembre ; en saison verte, forêts luxuriantes et Sud ensoleillé', en: 'Best from May to November; in the green season, lush forests and a sunny South', it: 'Ideale da maggio a novembre; nella stagione verde, foreste rigogliose e Sud soleggiato' }, {
    fr: 'Des Hautes Terres tempérées aux forêts pluviales de l’Est et au Sud ensoleillé : une grande variété de climats, et à partir de septembre, la saison des naissances de lémuriens.',
    en: 'From the temperate Highlands to the eastern rainforests and the sunny South: a great variety of climates, and from September, the lemur birth season.',
    it: 'Dagli Altopiani temperati alle foreste pluviali dell’Est e al Sud soleggiato: una grande varietà di climi e, da settembre, la stagione delle nascite dei lemuri.',
  }),
  // Côte Est et lémuriens (Côte Est, Sainte-Marie)
  'cote-est-et-lemuriens': entry('YEAR', { fr: 'Idéal de septembre à décembre ; en saison verte, forêts luxuriantes', en: 'Best from September to December; in the green season, lush forests', it: 'Ideale da settembre a dicembre; nella stagione verde, foreste rigogliose' }, {
    fr: 'Climat tropical chaud toute l’année ; les pluies, plus fréquentes de décembre à mars, entretiennent des forêts luxuriantes.',
    en: 'Warm tropical climate all year round; the rains, more frequent from December to March, keep the forests lush.',
    it: 'Clima tropicale caldo tutto l’anno; le piogge, più frequenti da dicembre a marzo, mantengono le foreste rigogliose.',
  }),
  // Madagascar Sud et RN7 (Hautes Terres, Est, Sud)
  'sud-et-rn7': entry('YEAR', { fr: 'Idéal toute l’année : Hautes Terres d’avril à octobre, Sud ensoleillé en toute saison', en: 'Great all year: Highlands from April to October, a sunny South in every season', it: 'Ideale tutto l’anno: Altopiani da aprile a ottobre, Sud soleggiato in ogni stagione' }, {
    fr: 'La RN7 est goudronnée, praticable toute l’année : Hautes Terres fraîches et sèches d’avril à octobre, Sud chaud et ensoleillé en toute saison.',
    en: 'The RN7 is paved and can be driven all year: cool, dry Highlands from April to October, a hot and sunny South in every season.',
    it: 'La RN7 è asfaltata e percorribile tutto l’anno: Altopiani freschi e secchi da aprile a ottobre, Sud caldo e soleggiato in ogni stagione.',
  }),
  // Nord de Madagascar et Nosy Be (précisions de Vonjy du 16/12/2026 : saison sèche d'avril à novembre, offre balnéaire de Nosy Be)
  'circuit-nord-et-nosibe': entry('YEAR', { fr: 'Idéal d’avril à novembre, réalisable toute l’année', en: 'Best from April to November, possible all year round', it: 'Ideale da aprile a novembre, fattibile tutto l’anno' }, {
    fr: 'Au Nord, la période la plus favorable est la saison sèche, généralement d’avril à novembre ; à Nosy Be, plages magnifiques, plongée sous-marine et excursions vers les îles environnantes.',
    en: 'In the North, the most favourable period is the dry season, generally from April to November; in Nosy Be, beautiful beaches, scuba diving and excursions to the surrounding islands.',
    it: 'Al Nord, il periodo più favorevole è la stagione secca, generalmente da aprile a novembre; a Nosy Be, spiagge magnifiche, immersioni subacquee ed escursioni verso le isole vicine.',
  }),
  'birding-tour': entry('YEAR', { fr: 'Idéal toute l’année, oiseaux encore plus actifs d’août à décembre', en: 'Great all year, birds even more active from August to December', it: 'Ideale tutto l’anno, uccelli ancora più attivi da agosto a dicembre' }, {
    fr: 'Les espèces endémiques sont présentes toute l’année ; d’août à décembre, la saison de reproduction rend les oiseaux encore plus actifs.',
    en: 'Endemic species are present all year round; from August to December, the breeding season makes the birds even more active.',
    it: 'Le specie endemiche sono presenti tutto l’anno; da agosto a dicembre la stagione della riproduzione rende gli uccelli ancora più attivi.',
  }),
  // Train Manakara (Hautes Terres → Côte Est)
  'train-manakara': entry('YEAR', { fr: 'Idéal d’avril à novembre ; en saison verte, côte Est chaude et luxuriante', en: 'Best from April to November; in the green season, a warm, lush East Coast', it: 'Ideale da aprile a novembre; nella stagione verde, costa Est calda e rigogliosa' }, {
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
  fr: { title: 'Quand partir', note: 'Tous mes circuits peuvent se faire toute l’année, sans saison morte ; je vous indique pour chacun la période idéale et ses atouts en saison verte (de novembre à mars).' },
  en: { title: 'When to go', note: 'All my tours can be done all year round, with no off-season; for each one, I show you the ideal period and its highlights in the green season (November to March).' },
  it: { title: 'Quando partire', note: 'Tutti i miei circuiti si possono fare tutto l’anno, senza bassa stagione; per ognuno vi indico il periodo ideale e i suoi punti di forza nella stagione verde (da novembre a marzo).' },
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
