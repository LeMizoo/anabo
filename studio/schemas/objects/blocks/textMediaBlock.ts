
import { altRule, pageLinkRule } from '../fieldRules'
import { headingTypographyFields } from '../headingTypographyFields'
import { imagePresentationField } from '../imagePresentationField'

export default {
  name: 'textMediaBlock',
  title: 'Texte + Média',
  type: 'object',
  fields: [
    { name: 'title', type: 'string', title: 'Titre de la section' },

    ...headingTypographyFields(),

    {
      name: 'content',
      type: 'array',
      title: 'Contenu',
      of: [
        {
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'H2', value: 'h2' },
            { title: 'H3', value: 'h3' },
            { title: 'Citation', value: 'blockquote' },
          ],
          lists: [
            { title: 'Puces', value: 'bullet' },
            { title: 'Numérotée', value: 'number' },
            { title: 'Points clés (Coches)', value: 'checkmarks' },
          ],
          marks: {
            decorators: [
              { title: 'Gras', value: 'strong' },
              { title: 'Italique', value: 'em' },
              { title: 'Souligné', value: 'underline' },
            ],
            annotations: [
              {
                name: 'link',
                type: 'object',
                title: 'Lien',
                fields: [
                  { name: 'href', type: 'url', title: 'URL' },
                  { name: 'blank', type: 'boolean', title: 'Nouvel onglet' },
                ],
              },
            ],
          },
        },
      ],
    },

    {
      name: 'image',
      type: 'image',
      title: 'Image',
      options: { hotspot: true },
      fields: [
        { name: 'alt', type: 'string', title: 'Texte alternatif', validation: altRule },
        imagePresentationField(),
      ],
    },

    {
      name: 'imagePosition',
      type: 'string',
      title: "Position de l'image",
      options: {
        list: [
          { title: 'Gauche', value: 'left' },
          { title: 'Droite', value: 'right' },
          { title: 'En haut', value: 'top' },
          { title: 'En bas', value: 'bottom' },
        ],
        layout: 'radio',
      },
      initialValue: 'right',
    },
    {
      name: 'imageSize',
      type: 'string',
      title: "Taille de l'image",
      options: {
        list: [
          { title: 'Petite', value: 'sm' },
          { title: 'Moyenne', value: 'md' },
          { title: 'Grande', value: 'lg' },
        ],
        layout: 'radio',
      },
      initialValue: 'lg',
    },

    {
      name: 'cta',
      type: 'object',
      title: 'Bouton (optionnel)',
      fields: [
        { name: 'label', type: 'string', title: 'Texte' },
        { name: 'link', type: 'string', title: 'Lien', validation: pageLinkRule },
      ],
    },

    {
      name: 'settings',
      type: 'blockSettings',
      title: 'Réglages de la section',
    },
  ],

  preview: {
    select: { title: 'title', media: 'image' },
    prepare({ title, media }: any) {
      return { title: title || 'Texte + Média', subtitle: 'Contenu', media }
    },
  },
}
