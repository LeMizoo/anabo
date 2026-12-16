import type { Locale } from './i18n'

/*
 * Circuits « Bientôt » (Beyond the classic, créés le 17/12/2026) : pages publiées dans Sanity, programme jour par jour
 * en préparation. Distances non validées pour les devis : rien dans totalDistanceKm ni dans l'Admin tant que Vonjy
 * ne les a pas confirmées. Ordre = priorité de Vonjy. Retirer un circuit de la liste quand il est prêt.
 */
export const COMING_SOON_SLUGS = [
  'sud-sauvage-tsimanampesotse',
  'andringitra-pic-boby',
  'extreme-sud-est-andohahela',
  'expedition-nord-ouest-baly-namoroka',
]

export const isComingSoon = (slug: string) => COMING_SOON_SLUGS.includes(slug)

/** Rang de priorité (0 = premier), -1 si le circuit n'est pas « Bientôt ». */
export const comingSoonRank = (slug: string) => COMING_SOON_SLUGS.indexOf(slug)

export const COMING_SOON_LABEL: Record<Locale, string> = { fr: 'Bientôt', en: 'Coming soon', it: 'Prossimamente' }
