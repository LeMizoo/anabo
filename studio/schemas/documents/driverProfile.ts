import { defineArrayMember, defineField, defineType } from 'sanity'
import { UserIcon } from '@sanity/icons'

/**
 * Profil du chauffeur-guide (/chauffeur-guide), un seul document, une rubrique par langue (21/12/2026).
 * Les circuits, escapades et avis de la page viennent de leurs propres rubriques. Ne rien écrire sans source.
 */
const ICONS = [
  { title: 'Diplôme', value: 'award' },
  { title: 'Route', value: 'route' },
  { title: 'Langues', value: 'languages' },
  { title: 'Badge', value: 'badge' },
  { title: 'Bouclier', value: 'shield' },
  { title: 'Clé', value: 'key' },
  { title: 'Carte', value: 'map' },
  { title: 'Cœur', value: 'heart' },
  { title: 'Personnes', value: 'users' },
  { title: 'Voiture', value: 'car' },
]
const LANGS = [
  { id: 'fr', title: 'Français' },
  { id: 'en', title: 'English' },
  { id: 'it', title: 'Italiano' },
] as const

const langFields = (lang: string) => [
  defineField({ name: 'meta', type: 'text', rows: 2, title: 'Description Google', validation: (Rule) => Rule.custom((v?: string) => (!v || v.length <= 160 ? true : `${v.length} caractères : Google coupe vers 160.`)).warning() }),
  defineField({ name: 'eyebrow', type: 'string', title: 'Surtitre' }),
  defineField({ name: 'title', type: 'string', title: 'Nom' }),
  defineField({ name: 'subtitle', type: 'string', title: 'Sous-titre' }),
  defineField({ name: 'intro', type: 'text', rows: 4, title: 'Présentation' }),
  defineField({
    name: 'facts',
    type: 'array',
    title: 'Points clés de la carte de profil',
    of: [defineArrayMember({
      type: 'object',
      name: 'fact',
      fields: [
        { name: 'icon', type: 'string', title: 'Icône', options: { list: ICONS } },
        { name: 'label', type: 'string', title: 'Intitulé' },
        { name: 'text', type: 'string', title: 'Texte' },
        { name: 'linkText', type: 'string', title: 'Texte à transformer en lien (facultatif)', description: 'Le passage du texte qui devient un lien, ex. le nom de l’institut.' },
        { name: 'linkUrl', type: 'url', title: 'Adresse du lien' },
      ],
      preview: { select: { title: 'label', subtitle: 'text' } },
    })],
  }),
  defineField({ name: 'reviewsSummary', type: 'string', title: 'Résumé des avis', description: 'Repères : {avg} (note moyenne) et {count} (nombre d’avis).' }),
  defineField({ name: 'whyTitle', type: 'string', title: 'Titre « Voyager avec une équipe locale »' }),
  defineField({
    name: 'why',
    type: 'array',
    title: 'Raisons',
    of: [defineArrayMember({
      type: 'object',
      name: 'reason',
      fields: [
        { name: 'icon', type: 'string', title: 'Icône', options: { list: ICONS } },
        { name: 'title', type: 'string', title: 'Titre' },
        { name: 'text', type: 'text', rows: 2, title: 'Texte' },
      ],
      preview: { select: { title: 'title', subtitle: 'text' } },
    })],
  }),
  defineField({ name: 'circuitsTitle', type: 'string', title: 'Titre des circuits' }),
  defineField({ name: 'circuitsIntro', type: 'string', title: 'Phrase sous le titre des circuits' }),
  defineField({ name: 'custom', type: 'string', title: 'Bouton « sur mesure »' }),
  defineField({ name: 'escapesTitle', type: 'string', title: 'Titre des escapades' }),
  defineField({ name: 'escapesIntro', type: 'text', rows: 2, title: 'Phrase des escapades' }),
  defineField({ name: 'reviewsTitle', type: 'string', title: 'Titre des avis' }),
  defineField({ name: 'reviewsTagline', type: 'string', title: 'Phrase sous le titre des avis' }),
  defineField({ name: 'cta', type: 'string', title: 'Bouton de devis' }),
  defineField({ name: 'about', type: 'string', title: 'Lien vers « À propos »' }),
].map((field) => ({ ...field, group: lang }))

export default defineType({
  name: 'driverProfile',
  title: 'Profil du chauffeur-guide',
  type: 'document',
  icon: UserIcon,
  groups: LANGS.map((lang, i) => ({ name: lang.id, title: lang.title, default: i === 0 })),
  fields: LANGS.map((lang) =>
    defineField({ name: lang.id, type: 'object', title: lang.title, group: lang.id, fields: langFields(lang.id).map(({ group, ...f }) => f) }),
  ),
  preview: { prepare: () => ({ title: 'Profil du chauffeur-guide' }) },
})
