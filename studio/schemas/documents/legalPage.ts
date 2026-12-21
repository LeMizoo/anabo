import { defineArrayMember, defineField, defineType } from 'sanity'
import { DocumentTextIcon } from '@sanity/icons'

/**
 * Page juridique (confidentialité, CGU, avertissement, paiement, cookies, annulation), une par langue (21/12/2026).
 * Repères remplacés automatiquement sur le site : {email} et {companyPhone} (coordonnées de l'entreprise),
 * {deposit}, {method}, {phone}, {holder} (Admin > Paiement et acompte).
 */
export const LEGAL_KEYS = [
  { title: 'Annulation et remboursement', value: 'cancellation' },
  { title: 'Conditions de paiement', value: 'payment-terms' },
  { title: 'Conditions générales (CGU)', value: 'terms' },
  { title: 'Politique de confidentialité', value: 'privacy-policy' },
  { title: 'Avertissement', value: 'disclaimer' },
  { title: 'Préférences cookies', value: 'cookie-preferences' },
]

export const legalSection = defineType({
  name: 'legalSection',
  title: 'Section',
  type: 'object',
  fields: [
    defineField({ name: 'title', type: 'string', title: 'Titre de la section', validation: (Rule) => Rule.required() }),
    defineField({
      name: 'body',
      type: 'array',
      title: 'Texte',
      description: 'Gras, liens, listes. Repères possibles : {email}, {companyPhone}, {deposit}, {method}, {phone}, {holder}.',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            { title: 'Normal', value: 'normal' },
            { title: 'Petit texte (note)', value: 'small' },
          ],
          lists: [
            { title: 'Liste à puces', value: 'bullet' },
            { title: 'Liste numérotée', value: 'number' },
          ],
          marks: {
            decorators: [{ title: 'Gras', value: 'strong' }],
            annotations: [{ name: 'link', type: 'object', title: 'Lien', fields: [{ name: 'href', type: 'url', title: 'Adresse', validation: (Rule) => Rule.uri({ scheme: ['http', 'https', 'mailto', 'tel'] }) }] }],
          },
        }),
      ],
    }),
    defineField({ name: 'companyIdentity', type: 'boolean', title: 'Ajouter l’identité de l’entreprise', description: 'Liste automatique : nom, raison sociale, adresse, téléphone, e-mail, NIF, STAT…', initialValue: false }),
    defineField({
      name: 'showWhen',
      type: 'string',
      title: 'Affichage',
      options: { list: [{ title: 'Toujours', value: 'always' }, { title: 'Seulement si un acompte est demandé (Admin)', value: 'deposit' }], layout: 'radio' },
      initialValue: 'always',
    }),
    defineField({ name: 'tone', type: 'string', title: 'Présentation', options: { list: [{ title: 'Carte blanche', value: 'card' }, { title: 'Encadré d’information (fond doré)', value: 'note' }], layout: 'radio' }, initialValue: 'card' }),
    defineField({ name: 'anchor', type: 'string', title: 'Ancre (lien interne)', description: 'Ex. « modification » pour un lien vers /fr/annulation#modification.', validation: (Rule) => Rule.regex(/^[a-z0-9-]*$/, { name: 'ancre' }) }),
  ],
  preview: {
    select: { title: 'title', identity: 'companyIdentity', showWhen: 'showWhen', tone: 'tone' },
    prepare: ({ title, identity, showWhen, tone }: Record<string, unknown>) => ({
      title: title as string,
      subtitle: [identity ? 'identité de l’entreprise' : null, showWhen === 'deposit' ? 'si acompte' : null, tone === 'note' ? 'encadré' : null].filter(Boolean).join(' · ') || undefined,
    }),
  },
})

export default defineType({
  name: 'legalPage',
  title: 'Page juridique',
  type: 'document',
  icon: DocumentTextIcon,
  fields: [
    defineField({ name: 'key', type: 'string', title: 'Page', options: { list: LEGAL_KEYS }, validation: (Rule) => Rule.required() }),
    defineField({ name: 'language', type: 'string', title: 'Langue', options: { list: [{ title: 'Français', value: 'fr' }, { title: 'English', value: 'en' }, { title: 'Italiano', value: 'it' }], layout: 'radio' }, validation: (Rule) => Rule.required() }),
    defineField({ name: 'title', type: 'string', title: 'Titre', validation: (Rule) => Rule.required() }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 2,
      title: 'Description Google',
      validation: (Rule) => Rule.custom((value?: string) => (!value || value.length <= 160 ? true : `${value.length} caractères : Google n’affichera que les 160 premiers.`)).warning(),
    }),
    defineField({ name: 'intro', type: 'text', rows: 3, title: 'Introduction' }),
    defineField({ name: 'sections', type: 'array', title: 'Sections', of: [defineArrayMember({ type: 'legalSection' })] }),
    defineField({ name: 'updated', type: 'string', title: 'Note de bas de page', description: 'Ex. « Dernière mise à jour : 1er décembre 2026 ».' }),
    defineField({ name: 'emailSubject', type: 'string', title: 'Objet de l’e-mail', description: 'Objet pré-rempli quand le visiteur clique sur l’adresse {email} (facultatif).' }),
  ],
  orderings: [{ title: 'Page puis langue', name: 'keyLang', by: [{ field: 'key', direction: 'asc' }, { field: 'language', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', language: 'language' },
    prepare: ({ title, language }: Record<string, unknown>) => ({ title: title as string, subtitle: String(language || '').toUpperCase() }),
  },
})
