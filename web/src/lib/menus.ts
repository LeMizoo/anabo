/**
 * Menus de l'en-tête, du pied de page et liens juridiques (21/12/2026).
 * Modifiables dans Sanity (Paramètres du site > Menus) ; une liste vide garde les menus ci-dessous.
 * Les adresses sont choisies dans une liste fermée (MENU_PATHS) : impossible de créer un lien cassé.
 */
type Lang = 'fr' | 'en' | 'it'
export type MenuLabel = Partial<Record<Lang, string>>
export type MenuItem = { href: string; label?: MenuLabel; hidden?: boolean }
export type MenusSettings = { header?: MenuItem[]; footer?: MenuItem[]; legal?: MenuItem[] }

/** Adresses proposées dans Studio et libellé par défaut de chacune. */
export const MENU_PATHS: Record<string, Required<MenuLabel>> = {
  '/': { fr: 'Accueil', en: 'Home', it: 'Home' },
  '/madagascar': { fr: 'Madagascar', en: 'Madagascar', it: 'Madagascar' },
  '/tour-ideas': { fr: 'Idées de circuits', en: 'Tour Ideas', it: 'Idee di viaggio' },
  '/trip-guidelines': { fr: 'Conseils de voyage', en: 'Trip Guidelines', it: 'Consigli di viaggio' },
  '/about-us': { fr: 'À propos', en: 'About Us', it: 'Chi siamo' },
  '/chauffeur-guide': { fr: 'Votre chauffeur-guide', en: 'Your driver-guide', it: 'Il vostro autista-guida' },
  '/contact': { fr: 'Contact', en: 'Contact', it: 'Contatti' },
  '/faq': { fr: 'FAQ', en: 'FAQ', it: 'FAQ' },
  '/promotions': { fr: 'Promotions', en: 'Special offers', it: 'Promozioni' },
  '/my-way': { fr: 'My Way', en: 'My Way', it: 'My Way' },
  '/annulation': { fr: 'Annulation et remboursement', en: 'Cancellation and refund', it: 'Cancellazione e rimborso' },
  '/privacy-policy': { fr: 'Politique de confidentialité', en: 'Privacy Policy', it: 'Informativa sulla privacy' },
  '/terms': { fr: 'Conditions générales d’utilisation', en: 'Terms of Use', it: 'Termini di utilizzo' },
  '/disclaimer': { fr: 'Avertissement', en: 'Disclaimer', it: 'Avvertenza' },
  '/payment-terms': { fr: 'Conditions de paiement', en: 'Payment Terms', it: 'Condizioni di pagamento' },
  '/cookie-preferences': { fr: 'Préférences de cookies', en: 'Cookie Preferences', it: 'Preferenze sui cookie' },
  '/politique-cookies': { fr: 'Politique de cookies', en: 'Cookie Policy', it: 'Informativa sui cookie' },
}

const items = (paths: string[]): MenuItem[] => paths.map((href) => ({ href }))

export const DEFAULT_MENUS: Required<MenusSettings> = {
  header: items(['/madagascar', '/tour-ideas', '/trip-guidelines', '/about-us', '/contact']),
  footer: items(['/', '/madagascar', '/tour-ideas', '/promotions', '/trip-guidelines', '/about-us', '/chauffeur-guide', '/contact', '/faq']),
  legal: items(['/annulation', '/privacy-policy', '/terms', '/disclaimer', '/payment-terms', '/cookie-preferences']),
}

export type ResolvedMenuItem = { href: string; label: string }

/**
 * Menu prêt à afficher : celui de Sanity s'il contient au moins un lien, sinon celui par défaut.
 * href rendu sans la langue ('' pour l'accueil), comme attendu par les composants.
 */
export function resolveMenu(kind: keyof MenusSettings, menus: MenusSettings | null | undefined, locale: string, options: { showOffers?: boolean } = {}): ResolvedMenuItem[] {
  const lang = (['fr', 'en', 'it'].includes(locale) ? locale : 'en') as Lang
  const configured = (menus?.[kind] || []).filter((item) => item?.href && MENU_PATHS[item.href])
  return (configured.length ? configured : DEFAULT_MENUS[kind])
    .filter((item) => !item.hidden)
    .filter((item) => item.href !== '/promotions' || options.showOffers)
    .map((item) => ({
      href: item.href === '/' ? '' : item.href,
      label: item.label?.[lang]?.trim() || MENU_PATHS[item.href][lang],
    }))
}
