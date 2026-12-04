export default {
  name: 'promotionsBlock',
  title: 'Promotions',
  type: 'object',
  fields: [
    { name: 'title', type: 'string', title: 'Titre de la section', description: 'Vide : « Nos offres du moment »' },
    { name: 'description', type: 'text', rows: 2, title: 'Texte d’introduction' },
    { name: 'limit', type: 'number', title: 'Nombre maximum d’offres affichées', initialValue: 3, validation: (Rule: any) => Rule.min(1).max(12).integer() },
    { name: 'circuitSlug', type: 'string', title: 'Seulement les offres d’un circuit (slug, facultatif)', description: 'Ex. sud-et-rn7. Vide : toutes les offres actives.' },
    { name: 'settings', type: 'blockSettings', title: 'Réglages de la section' },
  ],
  preview: {
    select: { title: 'title' },
    prepare({ title }: any) {
      return { title: title || 'Nos offres du moment', subtitle: 'Promotions actives (pourcentages réglés dans l’Admin)' }
    },
  },
}
