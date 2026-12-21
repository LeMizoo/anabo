import { defineField, defineType } from 'sanity'

/** Lieu du carrousel « Parcs, réserves et bonnes adresses » sous chaque circuit. */
export default defineType({
  name: 'place',
  title: 'Lieu à découvrir (parc, hôtel, restaurant)',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'localizedString', title: 'Nom', validation: (Rule) => Rule.required() }),
    defineField({ name: 'specialty', type: 'localizedString', title: 'Spécialité (une ligne)' }),
    defineField({
      name: 'categories',
      type: 'array',
      title: 'Catégories',
      description: 'La première est la catégorie principale.',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Parc national', value: 'national_park' },
          { title: 'Réserve', value: 'reserve' },
          { title: 'Hôtel', value: 'hotel' },
          { title: 'Restaurant', value: 'restaurant' },
        ],
      },
      validation: (Rule) => Rule.required().min(1),
    }),
    defineField({ name: 'townOrArea', type: 'string', title: 'Ville ou secteur', description: 'Ex. « Andasibe (RN2) »' }),
    defineField({ name: 'region', type: 'string', title: 'Région', description: 'Ex. « Alaotra-Mangoro »' }),
    defineField({ name: 'address', type: 'localizedString', title: 'Adresse ou situation' }),
    defineField({
      name: 'image',
      type: 'image',
      title: 'Photo',
      options: { hotspot: true },
      fields: [{ name: 'alt', type: 'localizedString', title: 'Description de la photo (accessibilité)' }],
    }),
    defineField({
      name: 'circuits',
      type: 'array',
      title: 'Circuits où ce lieu apparaît',
      description: 'Adresses (slug) des circuits, ex. « sud-et-rn7 ».',
      of: [{ type: 'string' }],
    }),
    defineField({ name: 'order', type: 'number', title: 'Ordre', description: '1 = en premier.' }),
    defineField({ name: 'active', type: 'boolean', title: 'Affiché sur le site', initialValue: true }),
  ],
  orderings: [{ title: 'Ordre', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'name.fr', subtitle: 'townOrArea', media: 'image', active: 'active' },
    prepare: ({ title, subtitle, media, active }: Record<string, any>) => ({ title: active === false ? `${title} (masqué)` : title, subtitle, media }),
  },
})
