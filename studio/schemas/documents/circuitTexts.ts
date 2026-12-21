import { defineField, defineType } from 'sanity'

/** Textes communs aux circuits (Idées de circuits, profil du chauffeur-guide, fiches). Un seul document. */
export default defineType({
  name: 'circuitTexts',
  title: 'Textes des circuits',
  type: 'document',
  fields: [
    defineField({ name: 'seasonTitle', type: 'localizedString', title: 'Titre du repère de saison', description: 'Ex. « Quand partir »' }),
    defineField({ name: 'seasonNote', type: 'localizedText', title: 'Phrase sur les saisons (au-dessus des cartes)' }),
    defineField({ name: 'allYearLabel', type: 'localizedString', title: 'Période par défaut', description: 'Pour un circuit sans période renseignée, ex. « Toute l’année ».' }),
    defineField({ name: 'comingSoonLabel', type: 'localizedString', title: 'Pastille « Bientôt »' }),
    defineField({
      name: 'groupTitles',
      type: 'object',
      title: 'Titres des groupes',
      description: 'Gardés en anglais dans toutes les langues.',
      fields: [
        { name: 'classic', type: 'string', title: 'Classic tours' },
        { name: 'beyond', type: 'string', title: 'Beyond the classic' },
        { name: 'escapes', type: 'string', title: 'Short escapes' },
      ],
    }),
    defineField({ name: 'escapesIntro', type: 'localizedText', title: 'Introduction des escapades (Idées de circuits)' }),
    defineField({ name: 'escapesNote', type: 'localizedString', title: 'Note sous les escapades' }),
  ],
  preview: { prepare: () => ({ title: 'Textes des circuits' }) },
})
