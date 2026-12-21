import type { Locale } from './i18n'
import { pickLang, type Catalog, type CircuitBestSeason } from './content'

/**
 * « Quand partir » : tous les circuits se font toute l'année, aucun n'est déconseillé (choix de Vonjy, 15/12/2026).
 * Période idéale, note climat et repère de couleur : Sanity, « Fiche circuit (saison, groupe, parcs) ».
 * Titre et phrase d'explication : Sanity, « Textes des circuits ».
 */
export type { CircuitBestSeason }

/** Circuit qui a une fiche dans Sanity (pastille de saison, astuces du site). */
export function isKnownCircuitSlug(catalog: Catalog, slug: string) {
  return slug in catalog.circuits
}

/** Titre du repère et phrase d'explication au-dessus des cartes. */
export function circuitSeasonTexts(catalog: Catalog, locale: Locale) {
  const lang = pickLang(locale)
  return { title: catalog.texts.seasonTitle[lang], note: catalog.texts.seasonNote[lang] }
}

/** Période conseillée d'un circuit : repères, libellé et raison (facultative). */
export function circuitSeasonInfo(catalog: Catalog, slug: string, locale: Locale) {
  const lang = pickLang(locale)
  const season = catalog.circuits[slug]?.season
  return {
    marks: season?.marks ?? ('YEAR' as CircuitBestSeason),
    label: (season?.label ?? catalog.texts.allYearLabel)[lang],
    why: season?.why?.[lang],
  }
}

/** Pastille prête pour une carte de circuit. */
export function circuitSeasonBadge(catalog: Catalog, slug: string, locale: Locale) {
  const info = circuitSeasonInfo(catalog, slug, locale)
  const sep = locale === 'fr' ? ' : ' : ': '
  return { season: info.marks, label: info.label, title: `${circuitSeasonTexts(catalog, locale).title}${sep}${info.label}${info.why ? ` — ${info.why}` : ''}` }
}
