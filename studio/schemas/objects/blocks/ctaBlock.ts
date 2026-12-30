
import { pageLinkRule } from '../fieldRules'
import { headingTypographyFields } from '../headingTypographyFields'

export default {
  name: 'ctaBlock',
  title: 'Call To Action',
  type: 'object',
  fields: [
    {
      name: 'title',
      type: 'string',
      title: 'Titre',
    },
    ...headingTypographyFields(),
    {
      name: 'description',
      type: 'text',
      title: 'Description',
      rows: 2,
    },
    {
      name: 'buttonLabel',
      type: 'string',
      title: 'Texte du bouton',
    },
    {
      name: 'buttonLink',
      type: 'string',
      title: 'Lien du bouton',
      description: 'Page du site : /tour-ideas, /contact… (sans la langue).',
      validation: pageLinkRule,
    },
    {
      name: 'variant',
      type: 'string',
      title: 'Style',
      options: {
        list: [
          { title: 'Primaire', value: 'primary' },
          { title: 'Secondaire', value: 'secondary' },
        ],
        layout: 'radio',
      },
      initialValue: 'primary',
    },
    {
      name: 'settings',
      type: 'blockSettings',
      title: 'Réglages de la section',
    },
  ],
  preview: {
    select: {
      title: 'title',
    },
    prepare({ title }: any) {
      return {
        title: title || 'Call To Action',
        subtitle: 'CTA',
      }
    },
  },
}
