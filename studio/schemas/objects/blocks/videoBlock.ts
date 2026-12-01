import { defineField } from 'sanity'

export default {
  name: 'videoBlock',
  title: 'Vidéo',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      title: 'Titre',
    }),
    defineField({
      name: 'description',
      type: 'text',
      title: 'Description',
      rows: 3,
    }),
    defineField({
      name: 'video',
      type: 'file',
      title: 'Fichier vidéo',
      options: { accept: 'video/*' },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'poster',
      type: 'image',
      title: 'Image de couverture (facultative)',
      options: { hotspot: true },
      fields: [{ name: 'alt', type: 'string', title: 'Texte alternatif' }],
    }),
    defineField({
      name: 'settings',
      type: 'blockSettings',
      title: 'Réglages de la section',
    }),
  ],
  preview: {
    select: { title: 'title', media: 'poster', filename: 'video.asset.originalFilename' },
    prepare({
      title,
      media,
      filename,
    }: {
      title?: string
      media?: unknown
      filename?: string
    }) {
      return {
        title: title || 'Vidéo',
        subtitle: filename || 'Bloc vidéo',
        media,
      }
    },
  },
}
