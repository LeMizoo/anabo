import { defineType } from 'sanity'

/** Texte court en trois langues (une ligne par langue). */
export const localizedString = defineType({
  name: 'localizedString',
  title: 'Texte FR / EN / IT',
  type: 'object',
  fields: [
    { name: 'fr', type: 'string', title: 'Français' },
    { name: 'en', type: 'string', title: 'English' },
    { name: 'it', type: 'string', title: 'Italiano' },
  ],
})

/** Paragraphe en trois langues. */
export const localizedText = defineType({
  name: 'localizedText',
  title: 'Paragraphe FR / EN / IT',
  type: 'object',
  fields: [
    { name: 'fr', type: 'text', rows: 3, title: 'Français' },
    { name: 'en', type: 'text', rows: 3, title: 'English' },
    { name: 'it', type: 'text', rows: 3, title: 'Italiano' },
  ],
})
