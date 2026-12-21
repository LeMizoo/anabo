import { defineField, defineType } from 'sanity'

/**
 * Parc géré par Madagascar National Parks, avec sa page officielle sur parcs-madagascar.com.
 * Chiffres repris tels quels des « Chiffres clés » de la page officielle : absent de la page = laisser vide.
 */
export default defineType({
  name: 'mnpPark',
  title: 'Parc MNP',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', title: 'Nom affiché', validation: (Rule) => Rule.required() }),
    defineField({
      name: 'url',
      type: 'url',
      title: 'Page officielle',
      description: 'Adresse sur parcs-madagascar.com, vérifiée (la page doit s’ouvrir et porter le nom du parc).',
      validation: (Rule) => Rule.required().uri({ scheme: ['https'] }),
    }),
    defineField({ name: 'areaHa', type: 'number', title: 'Superficie (hectares)', validation: (Rule) => Rule.required().positive() }),
    defineField({ name: 'lemurs', type: 'number', title: 'Espèces de lémuriens', description: 'Vide si la page officielle ne le donne pas.' }),
    defineField({ name: 'birds', type: 'number', title: 'Espèces d’oiseaux', description: 'Vide si la page officielle ne le donne pas.' }),
    defineField({ name: 'unesco', type: 'boolean', title: 'Patrimoine mondial UNESCO', initialValue: false }),
  ],
  orderings: [{ title: 'Nom', name: 'name', by: [{ field: 'name', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', area: 'areaHa', unesco: 'unesco' },
    prepare: ({ title, area, unesco }) => ({ title, subtitle: `${area ?? '?'} ha${unesco ? ' · UNESCO' : ''}` }),
  },
})
