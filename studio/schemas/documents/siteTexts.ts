import { defineField, defineType } from 'sanity'
import { TranslateIcon } from '@sanity/icons'
import fr from '../../../web/messages/fr.json'
import en from '../../../web/messages/en.json'
import it from '../../../web/messages/it.json'

/**
 * Textes du site (21/12/2026) : tous les libellés du site public (menus, boutons, formulaires, My Way, cookies, 404…),
 * rangés par thème (Général, Accueil et blocs, Circuits, Offres, Formulaires, Devis et prix, Compte et My Way, Cookies),
 * une rubrique repliable par élément du site, les trois langues côte à côte. Les champs sont tirés des fichiers de traduction du site
 * (web/messages/*.json) : une nouvelle phrase du site apparaît ici automatiquement au prochain déploiement du Studio.
 * Un champ vide garde le texte d'origine. Les repères entre accolades ({days}, {reference}…) doivent rester.
 */
type Tree = Record<string, Record<string, string | string[]>>
const DEFAULTS = { fr: fr as unknown as Tree, en: en as unknown as Tree, it: it as unknown as Tree }

const SECTION_TITLES: Record<string, string> = {
  nav: 'Menu, installation, hors ligne',
  footer: 'Pied de page',
  vonjyWord: 'Mot de Vonjy et lien Tripadvisor',
  themeToggle: 'Boutons clair / sombre',
  festiveGreeting: 'Vœux de fin d’année',
  publicNewsUi: 'Mini Vonjy « Salama » (bulle et conseils)',
  quoteBar: 'Boutons « Réserver mon voyage » et « Estimated price »',
  contactMe: 'Boutons « WhatsApp me / Écrivez-moi »',
  quickContact: 'Bouton WhatsApp flottant',
  errorPage: 'Page d’erreur',
  NotFound: 'Page introuvable (404)',
  common: 'Commun',
  metadata: 'Référencement',
  home: 'Accueil',
  heroSection: 'Grande image (Hero)',
  slider: 'Diaporama',
  slider3d: 'Diaporama 3D',
  lightbox: 'Visionneuse de photos',
  readMore: 'Lire la suite',
  imagePlaceholder: 'Image manquante',
  puzzleGallery: 'Galerie en mosaïque',
  videoBlock: 'Bloc vidéo',
  featuredVideo: 'Vidéos à la une',
  testimonials: 'Avis',
  tripadvisorWidget: 'Widget Tripadvisor',
  escapeCard: 'Cartes d’escapade',
  tourIdeas: 'Idées de circuits',
  tourIdeasCards: 'Idées de circuits : cartes',
  tourIdeasCustom: 'Idées de circuits : voyage à votre façon',
  circuitPage: 'Pages circuit',
  circuitPageExtras: 'Pages circuit : liens',
  circuitEssentials: 'Pages circuit : l’essentiel',
  placesCarousel: 'Pages circuit : lieux et vidéos',
  circuitOfYear: 'Circuit de l’année',
  circuitMarketing: 'Pastilles des circuits',
  promotions: 'Offres',
  promotionsPage: 'Page des offres',
  quotePromo: 'Offre dans l’estimation',
  contactForm: 'Formulaire de contact',
  contactFormExtra: 'Formulaire : prestations, saisons, routes',
  customQuoteForm: 'Formulaire sur mesure',
  quoteFormHello: 'Formulaire : mot de Vonjy',
  quoteFormGuide: 'Formulaire : guide de la demande de devis',
  customQuoteGuide: 'Formulaire : guide de la page Sur mesure',
  contactFormGuide: 'Formulaire : guide du message de contact',
  tripPreferencesUi: 'Formulaire : envies et budget',
  quotePage: 'Demande de devis',
  quoteEstimate: 'Estimation du devis',
  priceBreakdown: 'Détail du prix',
  quoteModification: 'Devis : modification du voyage',
  quoteDocuments: 'Devis : mes documents',
  timestamp: 'Date et heure',
  clientUpload: 'Envoi de documents',
  quoteLookup: 'Retrouver une demande',
  loginPage: 'Connexion',
  accountPage: 'Mon compte',
  sheetAccessPage: 'Fiche du circuit (accès)',
  myWayPage: 'Page My Way',
  myWayCart: 'Panier My Way',
  myWayAdd: 'Bouton « Ajouter à My Way »',
  guestCart: 'Panier sans compte',
  noGoogle: 'Sans compte Google',
  testimonialFormUi: 'Formulaire de témoignage',
  cookieBanner: 'Bandeau cookies',
  consent: 'Choix des cookies',
  cookiePolicy: 'Politique cookies',
}

/** Onglets du Studio : chaque rubrique est rangée dans un thème (les rubriques inconnues vont dans « Autres »). */
const THEMES: { name: string; title: string; sections: string[] }[] = [
  { name: 'general', title: 'Général', sections: ['nav', 'footer', 'common', 'vonjyWord', 'themeToggle', 'quoteBar', 'contactMe', 'quickContact', 'festiveGreeting', 'publicNewsUi', 'errorPage', 'NotFound', 'metadata'] },
  { name: 'pages', title: 'Accueil et blocs', sections: ['home', 'heroSection', 'slider', 'slider3d', 'lightbox', 'readMore', 'imagePlaceholder', 'puzzleGallery', 'videoBlock', 'featuredVideo', 'testimonials', 'tripadvisorWidget', 'escapeCard'] },
  { name: 'circuits', title: 'Circuits', sections: ['tourIdeas', 'tourIdeasCards', 'tourIdeasCustom', 'circuitPage', 'circuitPageExtras', 'circuitEssentials', 'placesCarousel', 'circuitOfYear', 'circuitMarketing'] },
  { name: 'offers', title: 'Offres', sections: ['promotions', 'promotionsPage', 'quotePromo'] },
  { name: 'forms', title: 'Formulaires', sections: ['contactForm', 'contactFormExtra', 'customQuoteForm', 'quoteFormHello', 'quoteFormGuide', 'customQuoteGuide', 'contactFormGuide', 'tripPreferencesUi', 'testimonialFormUi'] },
  { name: 'quotes', title: 'Devis et prix', sections: ['quotePage', 'quoteEstimate', 'priceBreakdown', 'quoteModification', 'quoteDocuments', 'timestamp', 'clientUpload', 'quoteLookup'] },
  { name: 'myway', title: 'Compte et My Way', sections: ['loginPage', 'accountPage', 'sheetAccessPage', 'myWayPage', 'myWayCart', 'myWayAdd', 'guestCart', 'noGoogle'] },
  { name: 'cookies', title: 'Cookies', sections: ['cookieBanner', 'consent', 'cookiePolicy'] },
]
const themeOf = (section: string) => THEMES.find((t) => t.sections.includes(section))?.name || 'others'

const placeholders = (text: string) => (text.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort().join(' ')
const short = (text: string) => (text.length > 70 ? `${text.slice(0, 67)}…` : text)

const LANGS = [
  { id: 'fr', title: 'Français' },
  { id: 'en', title: 'English' },
  { id: 'it', title: 'Italiano' },
] as const

function textField(section: string, key: string) {
  const defaults = Object.fromEntries(LANGS.map((l) => [l.id, String(DEFAULTS[l.id][section]?.[key] ?? '')])) as Record<string, string>
  const marks = placeholders(defaults.fr || defaults.en)
  const long = Math.max(...Object.values(defaults).map((v) => v.length)) > 80
  return defineField({
    name: key,
    title: short(defaults.fr || defaults.en || key),
    description: `Clé ${section}.${key}${marks ? ` · repères à garder : ${marks}` : ''}`,
    type: 'object',
    options: { columns: 3 },
    fields: LANGS.map((l) => ({
      name: l.id,
      title: l.title,
      type: long ? 'text' : 'string',
      ...(long ? { rows: 3 } : {}),
      placeholder: defaults[l.id],
      validation: (Rule: any) =>
        Rule.custom((value?: string) => {
          if (!value || !marks) return true
          return placeholders(value) === marks ? true : `Garder exactement les repères ${marks}`
        }),
    })),
  })
}

function listField(section: string, key: string) {
  return defineField({
    name: key,
    title: `${short(key)} (liste)`,
    description: `Clé ${section}.${key} · une entrée par ligne de liste`,
    type: 'object',
    options: { columns: 3 },
    fields: LANGS.map((l) => ({ name: l.id, title: l.title, type: 'array', of: [{ type: 'string' }] })),
  })
}

const sections = Object.keys(DEFAULTS.fr)

export default defineType({
  name: 'siteTexts',
  title: 'Textes du site',
  type: 'document',
  icon: TranslateIcon,
  groups: [
    ...THEMES.map((t, i) => ({ name: t.name, title: t.title, default: i === 0 })),
    ...(sections.some((s) => themeOf(s) === 'others') ? [{ name: 'others', title: 'Autres' }] : []),
  ],
  fields: sections.map((section) =>
    defineField({
      name: section,
      title: SECTION_TITLES[section] || section,
      type: 'object',
      group: themeOf(section),
      options: { collapsible: true, collapsed: true },
      fields: Object.entries(DEFAULTS.fr[section]).map(([key, value]) => (Array.isArray(value) ? listField(section, key) : textField(section, key))),
    }),
  ),
  preview: { prepare: () => ({ title: 'Textes du site' }) },
})
