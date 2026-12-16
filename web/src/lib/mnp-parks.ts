/*
 * Parcs gérés par Madagascar National Parks (MNP), avec leur page officielle sur parcs-madagascar.com
 * (autorisation du propriétaire du site). Adresses vérifiées le 16/12/2026 (code 200 et titre de page).
 * Par circuit : seulement les parcs cités dans ses textes Sanity comme étape ou visite.
 * La forêt de Kirindy (CNFEREF, privée) n'est pas Kirindy Mite : ne pas l'ajouter.
 * Ne rien ajouter sans vérifier l'adresse sur le site officiel.
 * Chiffres (16/12/2026) repris tels quels des « Chiffres clés » de chaque page officielle : superficie en hectares
 * (Sahamalaza : parc national seul), nombre d'espèces de lémuriens et d'oiseaux quand la page le donne,
 * label Patrimoine mondial UNESCO quand la page l'annonce. Absent de la page = absent ici.
 */
const MNP_BASE = 'https://parcs-madagascar.com/parc/'

type ParkInfo = { name: string; slug: string; areaHa: number; lemurs?: number; birds?: number; unesco?: boolean }

export const MNP_PARKS = {
  analamazaotra: { name: 'Analamazaotra (Andasibe)', slug: 'analamazaotra', areaHa: 874, lemurs: 14, birds: 108 },
  mantadia: { name: 'Mantadia', slug: 'mantadia', areaHa: 15480, lemurs: 14, birds: 108 },
  ankarafantsika: { name: 'Ankarafantsika', slug: 'ankarafantsika', areaHa: 136513, lemurs: 8, birds: 127, unesco: true },
  isalo: { name: 'Isalo', slug: 'isalo-3', areaHa: 81540, lemurs: 7, birds: 77 },
  lokobe: { name: 'Lokobe', slug: 'lokobe', areaHa: 862 },
  marojejy: { name: 'Marojejy', slug: 'marojejy', areaHa: 60050, lemurs: 11, birds: 118, unesco: true },
  masoala: { name: 'Masoala', slug: 'masoala', areaHa: 240000, lemurs: 10, birds: 102, unesco: true },
  mikea: { name: 'Mikea', slug: 'mikea', areaHa: 184630, lemurs: 9, birds: 112, unesco: true },
  montagneDambre: { name: 'Montagne d’Ambre', slug: 'montagne-dambre', areaHa: 30538 },
  nosyHara: { name: 'Nosy Hara', slug: 'nosy-hara', areaHa: 125471 },
  nosyTanihely: { name: 'Nosy Tanikely', slug: 'nosy-tanihely', areaHa: 340, lemurs: 2, birds: 19 },
  nosyVe: { name: 'Nosy Ve Androka', slug: 'nosy-ve-androka', areaHa: 91445 },
  ranomafana: { name: 'Ranomafana', slug: 'ranomafana', areaHa: 43550, lemurs: 14, birds: 125 },
  sahamalaza: { name: 'Sahamalaza – îles Radama', slug: 'sahamalaza-iles-radama', areaHa: 26035, lemurs: 9 },
  tsimanampesotse: { name: 'Tsimanampesotse', slug: 'tsimanampesotse', areaHa: 202525, unesco: true },
  bemaraha: { name: 'Tsingy de Bemaraha', slug: 'tsingy-de-bemaraha', areaHa: 157710, unesco: true },
  zombitse: { name: 'Zombitse-Vohibasia', slug: 'zombitse-vohibasia', areaHa: 36308, lemurs: 8 },
  ankarana: { name: 'Ankarana', slug: 'ankarana', areaHa: 18225, lemurs: 10, birds: 113, unesco: true },
  andranomena: { name: 'Andranomena', slug: 'andranomena', areaHa: 8170.8, lemurs: 7 },
  // Ajoutés le 17/12/2026 (circuits « Bientôt ») ; la page d'Andringitra a l'adresse officielle « ankarafantsika-3 » (titre vérifié).
  andringitra: { name: 'Andringitra', slug: 'ankarafantsika-3', areaHa: 31160, lemurs: 10 },
  andohahela: { name: 'Andohahela', slug: 'andohahela', areaHa: 76140, lemurs: 14, birds: 129, unesco: true },
  baieDeBaly: { name: 'Baie de Baly', slug: 'baie-de-baly', areaHa: 57418 },
  namoroka: { name: 'Tsingy de Namoroka', slug: 'tsingy-de-namoroka', areaHa: 22227, lemurs: 9, birds: 102 },
} satisfies Record<string, ParkInfo>

type ParkKey = keyof typeof MNP_PARKS

const CIRCUIT_PARKS: Record<string, ParkKey[]> = {
  'baobab-et-tsingy': ['bemaraha', 'andranomena'],
  'circuit-safari-en-voiture': ['analamazaotra', 'mantadia', 'ranomafana', 'isalo', 'zombitse'],
  'circuit-nord-et-nosibe': ['ankarafantsika', 'lokobe', 'nosyTanihely', 'ankarana', 'montagneDambre', 'nosyHara', 'sahamalaza', 'marojejy', 'masoala'],
  'sud-et-rn7': ['ranomafana', 'isalo', 'zombitse', 'nosyVe'],
  'lemuriens-et-circuit-vers-l-est': ['analamazaotra', 'mantadia', 'ranomafana'],
  'voyage-hors-route-et-baobabs': ['ranomafana', 'isalo', 'zombitse', 'mikea', 'bemaraha'],
  'train-manakara': ['ranomafana'],
  'cote-est-et-lemuriens': ['analamazaotra', 'mantadia', 'ranomafana'],
  'sud-sauvage-tsimanampesotse': ['tsimanampesotse'],
  'andringitra-pic-boby': ['andringitra'],
  'extreme-sud-est-andohahela': ['andohahela'],
  'expedition-nord-ouest-baly-namoroka': ['baieDeBaly', 'namoroka'],
  'birding-tour': ['analamazaotra', 'mantadia', 'ankarafantsika', 'ranomafana', 'isalo', 'zombitse', 'nosyVe', 'tsimanampesotse'],
}

export function circuitParks(slug: string) {
  return (CIRCUIT_PARKS[slug] ?? []).map((key) => {
    const park: ParkInfo = MNP_PARKS[key]
    return { name: park.name, url: `${MNP_BASE}${park.slug}/`, areaHa: park.areaHa, lemurs: park.lemurs, birds: park.birds, unesco: park.unesco ?? false }
  })
}
