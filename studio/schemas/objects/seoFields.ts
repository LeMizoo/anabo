export default {
  name: 'seoFields',
  title: 'Champs SEO',
  type: 'object',
  options: { collapsible: true, collapsed: false },
  fields: [
    {
      name: 'metaTitle',
      type: 'string',
      title: 'Meta Title',
      description: 'Titre affiché dans Google (max 60 caractères)',
      validation: (Rule: any) =>
        Rule.custom((value?: string) => (!value || value.length <= 60 ? true : `${value.length} caractères : Google coupe vers 60.`)).warning(),
    },
    {
      name: 'metaDescription',
      type: 'text',
      title: 'Meta Description',
      description: 'Description dans Google : 120 à 160 caractères (au-delà, Google la coupe).',
      rows: 3,
      // Avertissement seulement : un texte trop long ne bloque plus la publication (21/12/2026).
      validation: (Rule: any) =>
        Rule.custom((value?: string) =>
          !value || value.length <= 160 ? true : `${value.length} caractères : Google n’affichera que les 160 premiers. Raccourcissez si possible.`,
        ).warning(),
    },
    {
      name: 'keywords',
      type: 'array',
      title: 'Mots-clés',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
    },
    {
      name: 'ogImage',
      type: 'image',
      title: 'Image Open Graph',
      description: 'Image pour les partages sociaux (1200x630px)',
    },
    {
      name: 'canonicalUrl',
      type: 'url',
      title: 'URL Canonique',
    },
    {
      name: 'noIndex',
      type: 'boolean',
      title: 'No Index',
      initialValue: false,
    },
  ],
}
