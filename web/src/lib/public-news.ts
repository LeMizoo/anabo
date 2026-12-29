/**
 * Mini Vonjy du site public (PublicNews) : sa bulle « Salama » et un conseil adapté à la page dans son mini-guide.
 * Titre et phrase d'accueil dans Textes du site (publicNewsUi), conseils ci-dessous.
 * Voix de Vonjy (première personne), tutoiement pour tout nouveau texte (FR/EN/IT), aucun fait inventé.
 */
export type PublicNewsLang = 'fr' | 'en' | 'it'

/** Évènement diffusé à l'ouverture (true) et à la fermeture (false) de la bulle ou du mini-guide, pour la carte d'installation. */
export const PUBLIC_NEWS_EVENT = 'anabo-public-news'

/**
 * Conseils de Vonjy, sous l'accueil « Salama » (adaptés à la page, sinon un conseil général, à tour de rôle).
 * Depuis le 23/12/2026, leurs textes (titre, texte, lien) sont dans Textes du site > Général > Mini Vonjy « Salama »
 * (messages publicNewsUi.tip_<clé>_title / _body / _link), modifiables dans Sanity. Ici : la page où chacun s'affiche et son lien.
 * Un conseil dont le titre est vide n'est pas affiché.
 */
export type PublicTipContext = 'circuit' | 'tour-ideas' | 'profile' | 'any'
export type PublicTip = {
  id: string
  /** Clé des textes : publicNewsUi.tip_<key>_title, _body, _link */
  key: string
  context: PublicTipContext
  /** Chemin sans la langue ; « {slug} » est remplacé par le circuit de la page */
  href: string
}

export const PUBLIC_TIPS: PublicTip[] = [
  { id: 'circuit-devis', key: 'circuit', context: 'circuit', href: '/sur-mesure' },
  { id: 'combiner-circuits', key: 'combine', context: 'tour-ideas', href: '/contact' },
  { id: 'escapades-devis', key: 'escapes', context: 'profile', href: '/chauffeur-guide#escapades' },
  { id: 'devis-gratuit', key: 'free', context: 'any', href: '/sur-mesure' },
  { id: 'sur-mesure', key: 'custom', context: 'any', href: '/sur-mesure' },
  { id: 'prix-immediat', key: 'price', context: 'any', href: '/tour-ideas' },
]
