import { defineField, defineType } from 'sanity'

/**
 * Escapade de quelques jours, à ajouter avant ou après un circuit (profil du chauffeur-guide et Idées de circuits).
 * Ce n'est pas un circuit : pas de page, pas de calcul de prix. Durées et distances approximatives.
 */
export default defineType({
  name: 'shortEscape',
  title: 'Escapade (Short escapes)',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'localizedString', title: 'Titre', validation: (Rule) => Rule.required() }),
    defineField({ name: 'when', type: 'localizedString', title: 'Période', description: 'Formulée positivement : aucun voyage n’est déconseillé.' }),
    defineField({ name: 'length', type: 'localizedString', title: 'Durée et distance' }),
    defineField({ name: 'summary', type: 'localizedText', title: 'Résumé' }),
    defineField({
      name: 'days',
      type: 'array',
      title: 'Jour par jour',
      description: 'Une entrée par jour, commençant par « Jour 1 : … ».',
      of: [{ type: 'localizedText' }],
    }),
    defineField({ name: 'note', type: 'localizedText', title: 'Note (facultative)' }),
    defineField({ name: 'order', type: 'number', title: 'Ordre', description: '1 = en premier.' }),
    defineField({ name: 'active', type: 'boolean', title: 'Affichée sur le site', initialValue: true }),
  ],
  orderings: [{ title: 'Ordre', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'title.fr', subtitle: 'length.fr', active: 'active' },
    prepare: ({ title, subtitle, active }) => ({ title: active === false ? `${title} (masquée)` : title, subtitle }),
  },
})
