import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { assist } from '@sanity/assist'
import { schemaTypes } from './schemas/schema'
import { SINGLETONS, structure } from './structure'
import { TRANSLATED_TYPES, withTranslationReminder } from './components/TranslationReminder'

const singletonTypes = new Set<string>(Object.keys(SINGLETONS))

export default defineConfig({
  name: 'anabo-cms',
  title: process.env.SANITY_STUDIO_TITLE || 'ANABO ROADTRIP — CMS',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID!,
  dataset: process.env.SANITY_STUDIO_DATASET!,
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: '2024-10-06' }),
    assist({
      translate: {
        document: {
          languageField: 'language',
          documentTypes: ['page'],
        },
      },
    }),
  ],
  schema: {
    types: schemaTypes,
    // Paramètres du site et Textes des circuits : un seul document, pas de « Créer » en double
    templates: (templates) => templates.filter(({ schemaType }) => !singletonTypes.has(schemaType)),
  },
  // Recherche du haut : plein texte dans tout le contenu (blocs, FAQ, jours des circuits…), pas seulement les titres
  search: { strategy: 'groq2024' },
  document: {
    newDocumentOptions: (prev, { creationContext }) =>
      creationContext.type === 'global' ? prev.filter((item) => !singletonTypes.has(item.templateId)) : prev,
    actions: (prev, { schemaType }) => {
      if (singletonTypes.has(schemaType)) return prev.filter(({ action }) => action !== 'delete' && action !== 'duplicate' && action !== 'unpublish')
      // Pages et pages juridiques : après Publish, rappel des autres langues (lien vers chaque version)
      if (TRANSLATED_TYPES.has(schemaType)) return prev.map((item) => (item.action === 'publish' ? withTranslationReminder(item) : item))
      return prev
    },
  },
})