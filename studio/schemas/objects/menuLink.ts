import { defineField, defineType } from 'sanity'
import { LinkIcon } from '@sanity/icons'

/** Lien de menu (Paramètres du site > Menus). Adresses en liste fermée : même liste que web/src/lib/menus.ts. */
export const MENU_PATHS = [
  { title: 'Accueil', value: '/' },
  { title: 'Madagascar', value: '/madagascar' },
  { title: 'Idées de circuits', value: '/tour-ideas' },
  { title: 'Conseils de voyage', value: '/trip-guidelines' },
  { title: 'À propos', value: '/about-us' },
  { title: 'Votre chauffeur-guide (profil)', value: '/chauffeur-guide' },
  { title: 'Contact', value: '/contact' },
  { title: 'FAQ', value: '/faq' },
  { title: 'Promotions (masqué si les offres sont désactivées)', value: '/promotions' },
  { title: 'My Way', value: '/my-way' },
  { title: 'Annulation et remboursement', value: '/annulation' },
  { title: 'Politique de confidentialité', value: '/privacy-policy' },
  { title: 'Conditions générales d’utilisation', value: '/terms' },
  { title: 'Avertissement', value: '/disclaimer' },
  { title: 'Conditions de paiement', value: '/payment-terms' },
  { title: 'Préférences de cookies', value: '/cookie-preferences' },
  { title: 'Politique de cookies', value: '/politique-cookies' },
]

export default defineType({
  name: 'menuLink',
  title: 'Lien',
  type: 'object',
  icon: LinkIcon,
  fields: [
    defineField({ name: 'href', type: 'string', title: 'Page', options: { list: MENU_PATHS }, validation: (Rule) => Rule.required() }),
    defineField({
      name: 'label',
      type: 'object',
      title: 'Libellé (facultatif)',
      description: 'Vide = nom habituel de la page dans chaque langue.',
      options: { collapsible: true, collapsed: true },
      fields: [
        { name: 'fr', type: 'string', title: 'Français' },
        { name: 'en', type: 'string', title: 'English' },
        { name: 'it', type: 'string', title: 'Italiano' },
      ],
    }),
    defineField({ name: 'hidden', type: 'boolean', title: 'Masquer ce lien', initialValue: false }),
  ],
  preview: {
    select: { href: 'href', fr: 'label.fr', hidden: 'hidden' },
    prepare: ({ href, fr, hidden }: Record<string, any>) => ({
      title: fr || MENU_PATHS.find((p) => p.value === href)?.title || href,
      subtitle: [href, hidden ? 'masqué' : null].filter(Boolean).join(' · '),
    }),
  },
})
