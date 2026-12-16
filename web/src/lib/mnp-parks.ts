/*
 * Parcs gérés par Madagascar National Parks (MNP), avec leur page officielle sur parcs-madagascar.com
 * (autorisation du propriétaire du site). Adresses vérifiées le 16/12/2026 (code 200 et titre de page).
 * Par circuit : seulement les parcs cités dans ses textes Sanity comme étape ou visite.
 * La forêt de Kirindy (CNFEREF, privée) n'est pas Kirindy Mite : ne pas l'ajouter.
 * Ne rien ajouter sans vérifier l'adresse sur le site officiel.
 */
const MNP_BASE = 'https://parcs-madagascar.com/parc/'

export const MNP_PARKS = {
  analamazaotra: { name: 'Analamazaotra (Andasibe)', slug: 'analamazaotra' },
  mantadia: { name: 'Mantadia', slug: 'mantadia' },
  ankarafantsika: { name: 'Ankarafantsika', slug: 'ankarafantsika' },
  isalo: { name: 'Isalo', slug: 'isalo-3' },
  lokobe: { name: 'Lokobe', slug: 'lokobe' },
  marojejy: { name: 'Marojejy', slug: 'marojejy' },
  masoala: { name: 'Masoala', slug: 'masoala' },
  mikea: { name: 'Mikea', slug: 'mikea' },
  montagneDambre: { name: 'Montagne d’Ambre', slug: 'montagne-dambre' },
  nosyHara: { name: 'Nosy Hara', slug: 'nosy-hara' },
  nosyTanihely: { name: 'Nosy Tanikely', slug: 'nosy-tanihely' },
  nosyVe: { name: 'Nosy Ve Androka', slug: 'nosy-ve-androka' },
  ranomafana: { name: 'Ranomafana', slug: 'ranomafana' },
  sahamalaza: { name: 'Sahamalaza – îles Radama', slug: 'sahamalaza-iles-radama' },
  tsimanampesotse: { name: 'Tsimanampesotse', slug: 'tsimanampesotse' },
  bemaraha: { name: 'Tsingy de Bemaraha', slug: 'tsingy-de-bemaraha' },
  zombitse: { name: 'Zombitse-Vohibasia', slug: 'zombitse-vohibasia' },
  ankarana: { name: 'Ankarana', slug: 'ankarana' },
  andranomena: { name: 'Andranomena', slug: 'andranomena' },
} as const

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
  'birding-tour': ['analamazaotra', 'mantadia', 'ankarafantsika', 'ranomafana', 'isalo', 'zombitse', 'nosyVe', 'tsimanampesotse'],
}

export function circuitParks(slug: string) {
  return (CIRCUIT_PARKS[slug] ?? []).map((key) => ({ name: MNP_PARKS[key].name, url: `${MNP_BASE}${MNP_PARKS[key].slug}/` }))
}
