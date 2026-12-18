/**
 * Groupes de circuits communs à Idées de circuits et au slider 3D de l'accueil (demandes de Vonjy des 16 et 18/12/2026).
 * Titres gardés en anglais dans toutes les langues (choix de Vonjy).
 */
// Ampefy, Andasibe et Grand Sud ajoutés aux classiques (précision de Vonjy du 16/12/2026).
export const CLASSIC_SLUGS = ['sud-et-rn7', 'cote-est-et-lemuriens', 'baobab-et-tsingy', 'circuit-nord-et-nosibe', 'ampefy-et-la-campagne', 'lemuriens-et-circuit-vers-l-est', 'voyage-hors-route-et-baobabs']

export const GROUP_TITLES = { classic: 'Classic tours', beyond: 'Beyond the classic', escapes: 'Short escapes' } as const
export type TourGroup = keyof typeof GROUP_TITLES

/** Ancres des groupes sur la page Idées de circuits. */
export const GROUP_ANCHORS: Record<TourGroup, string> = { classic: 'classic-tours', beyond: 'beyond-the-classic', escapes: 'escapades' }

/** Adresse de circuit (« /sud-et-rn7 », « /fr/sud-et-rn7/ ») → son identifiant. */
export function slugFromPath(path?: string): string {
  if (!path || /^[a-z]+:/i.test(path)) return ''
  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean)
  return parts[parts.length - 1] || ''
}
