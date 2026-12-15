export default {
  name: 'testimonial',
  title: 'Témoignage',
  type: 'document',
  fields: [
    {
      name: 'authorName',
      type: 'string',
      title: 'Nom du client',
      validation: (Rule: any) => Rule.required(),
    },
    { name: 'authorCountry', type: 'string', title: 'Pays' },
    {
      name: 'authorPhoto',
      type: 'image',
      title: 'Photo de profil',
      options: { hotspot: true },
    },
    {
      name: 'testimonialImage',
      type: 'image',
      title: 'Image du témoignage (optionnelle)',
      description: 'Photo du voyage ou illustration affichée avec le témoignage.',
      options: { hotspot: true },
      fields: [
        { name: 'alt', type: 'string', title: 'Texte alternatif' },
      ],
    },
    {
      name: 'content',
      type: 'text',
      title: 'Témoignage',
      rows: 4,
      validation: (Rule: any) => Rule.required().min(20),
    },
    {
      name: 'translations',
      type: 'object',
      title: 'Traductions (optionnel)',
      description:
        'Pour un avis écrit dans une autre langue (par exemple en malgache) : la traduction dans la langue du visiteur s’affiche sous le texte original. Écrire sans guillemets.',
      options: { collapsible: true, collapsed: false },
      fields: [
        { name: 'fr', type: 'text', rows: 2, title: 'Français' },
        { name: 'en', type: 'text', rows: 2, title: 'English' },
        { name: 'it', type: 'text', rows: 2, title: 'Italiano' },
      ],
    },
    {
      name: 'rating',
      type: 'number',
      title: 'Note (1-5)',
      initialValue: 5,
      validation: (Rule: any) => Rule.min(1).max(5).integer(),
    },
    { name: 'date', type: 'date', title: 'Date' },
    {
      name: 'source',
      type: 'string',
      title: 'Source',
      options: {
        list: [
          { title: 'TripAdvisor', value: 'TripAdvisor' },
          { title: 'Google', value: 'Google' },
          { title: 'Direct', value: 'Direct' },
        ],
      },
      initialValue: 'TripAdvisor',
    },
    {
      name: 'circuits',
      type: 'array',
      title: 'Circuit(s) concerné(s)',
      description: 'L’avis s’affiche aussi sur la page de ces circuits.',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Madagascar Sud et RN7', value: 'sud-et-rn7' },
          { title: 'Circuit nature et faune', value: 'circuit-safari-en-voiture' },
          { title: 'Baobab et Tsingy', value: 'baobab-et-tsingy' },
          { title: 'Circuit du Grand Sud (hors-route)', value: 'voyage-hors-route-et-baobabs' },
          { title: 'Nord de Madagascar et Nosy Be', value: 'circuit-nord-et-nosibe' },
          { title: 'Observation des oiseaux', value: 'birding-tour' },
          { title: 'Côte Est et lémuriens', value: 'cote-est-et-lemuriens' },
          { title: 'Andasibe et ses lémuriens', value: 'lemuriens-et-circuit-vers-l-est' },
          { title: 'Train Manakara', value: 'train-manakara' },
          { title: 'Ampefy et la cascade de la Lily', value: 'ampefy-et-la-campagne' },
        ],
      },
    },
    {
      name: 'published',
      type: 'boolean',
      title: 'Afficher sur le site',
      description: 'Uniquement pour un avis réel, avec l’accord du client.',
      initialValue: true,
    },
    {
      name: 'featured',
      type: 'boolean',
      title: '⭐ Mettre en avant',
      initialValue: false,
    },
  ],
  preview: {
    select: { title: 'authorName', subtitle: 'content', media: 'authorPhoto' },
    prepare({ title, subtitle, media }: any) {
      return {
        title: title || 'Témoignage',
        subtitle: subtitle?.substring(0, 50) + '...',
        media,
      }
    },
  },
}
