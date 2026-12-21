import type { Catalog, TourGroup } from './content'

/**
 * Groupes de circuits communs à Idées de circuits et au slider 3D de l'accueil (demandes de Vonjy des 16 et 18/12/2026).
 * Groupe et ordre : Sanity, « Fiche circuit » ; titres (gardés en anglais) : Sanity, « Textes des circuits ».
 * Fichier sans accès à Sanity : utilisable dans les composants client.
 */
export type { TourGroup }

/** Circuits « Classic tours », dans l'ordre choisi dans Sanity. */
export function classicSlugs(catalog: Catalog): string[] {
  return Object.values(catalog.circuits)
    .filter((c) => c.group === 'classic')
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.slug.localeCompare(b.slug))
    .map((c) => c.slug)
}

/** Ancres des groupes sur la page Idées de circuits. */
export const GROUP_ANCHORS: Record<TourGroup, string> = { classic: 'classic-tours', beyond: 'beyond-the-classic', escapes: 'escapades' }

/** Adresse de circuit (« /sud-et-rn7 », « /fr/sud-et-rn7/ ») → son identifiant. */
export function slugFromPath(path?: string): string {
  if (!path || /^[a-z]+:/i.test(path)) return ''
  const parts = path.split(/[?#]/)[0].split('/').filter(Boolean)
  return parts[parts.length - 1] || ''
}
