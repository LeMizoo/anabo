import type { Locale } from './i18n'
import { pickLang, type Catalog } from './content'

/*
 * Circuits « Bientôt » (Beyond the classic, créés le 17/12/2026) : case « Bientôt » de la fiche circuit dans Sanity.
 * Programme jour par jour en préparation ; distances non validées pour les devis (rien dans totalDistanceKm ni dans
 * l'Admin tant que Vonjy ne les a pas confirmées). Ordre de priorité = « Ordre dans le groupe » de la fiche.
 */
export const isComingSoon = (catalog: Catalog, slug: string) => catalog.circuits[slug]?.comingSoon === true

/** Rang de priorité (0 = premier), -1 si le circuit n'est pas « Bientôt ». */
export function comingSoonRank(catalog: Catalog, slug: string) {
  const info = catalog.circuits[slug]
  if (!info?.comingSoon) return -1
  return Math.max(0, (info.order ?? 99) - 1)
}

export const comingSoonLabel = (catalog: Catalog, locale: Locale) => catalog.texts.comingSoonLabel[pickLang(locale)]
