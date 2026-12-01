import { defineField } from 'sanity'

const localizedText = (name: 'title' | 'description', title: string) =>
  defineField({
    name,
    type: 'object',
    title,
    fields: [
      { name: 'fr', type: name === 'title' ? 'string' : 'text', title: 'Français' },
      { name: 'en', type: name === 'title' ? 'string' : 'text', title: 'English' },
      { name: 'it', type: name === 'title' ? 'string' : 'text', title: 'Italiano' },
    ],
  })

export default {
  name: 'discoverVideo',
  title: 'Vidéo à découvrir',
  type: 'object',
  fields: [
    localizedText('title', 'Titres'),
    localizedText('description', 'Descriptions'),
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
      name: 'active',
      type: 'boolean',
      title: 'Afficher sur les circuits',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'title.fr',
      media: 'poster',
      filename: 'video.asset.originalFilename',
      active: 'active',
    },
    prepare({
      title,
      media,
      filename,
      active,
    }: {
      title?: string
      media?: unknown
      filename?: string
      active?: boolean
    }) {
      return {
        title: title || 'Vidéo à découvrir',
        subtitle: `${active === false ? 'Masquée' : 'Visible'} · ${filename || 'sans fichier'}`,
        media,
      }
    },
  },
}
