import { defineField } from 'sanity'

const CIRCUITS = [
  { title: 'Madagascar Sud et RN7', value: 'sud-et-rn7' },
  { title: 'Circuit nature et faune', value: 'circuit-safari-en-voiture' },
  { title: 'Baobab et Tsingy', value: 'baobab-et-tsingy' },
  { title: 'Circuit du Grand Sud (hors-route)', value: 'voyage-hors-route-et-baobabs' },
  { title: 'Nord de Madagascar et Nosy Be', value: 'circuit-nord-et-nosibe' },
  { title: 'Observation des oiseaux', value: 'birding-tour' },
  { title: 'Côte Est et lémuriens', value: 'cote-est-et-lemuriens' },
  { title: 'Andasibe et ses lémuriens', value: 'lemuriens-et-circuit-vers-l-est' },
  { title: 'Train Manakara', value: 'train-manakara' },
  { title: 'Ampefy et la cascade de la Lily', value: 'ampefy-et-la-campagne' },
]

const localized = (code: 'fr' | 'en' | 'it', title: string) => ({
  name: code,
  type: 'object',
  title,
  options: { collapsible: true, collapsed: code !== 'fr' },
  fields: [
    { name: 'title', type: 'string', title: 'Titre de l’offre', description: 'Ex. « Saison verte : partez au Sud »' },
    { name: 'teaser', type: 'string', title: 'Accroche courte (carte)' },
    { name: 'description', type: 'text', rows: 4, title: 'Description' },
    { name: 'conditions', type: 'text', rows: 2, title: 'Conditions (petits caractères)', description: 'Ex. « Valable pour un départ entre le 1er février et le 31 mars, hors frais de bac. »' },
    { name: 'ctaLabel', type: 'string', title: 'Texte du bouton', description: 'Vide : « Demander un devis »' },
  ],
})

/**
 * Promotion : contenu marketing dans Sanity.
 * Le pourcentage de réduction (10 à 20 %) et l’activation se règlent dans l’Admin > Promotions.
 */
export default {
  name: 'promotion',
  title: 'Promotion',
  type: 'document',
  fields: [
    defineField({
      name: 'internalName',
      type: 'string',
      title: 'Nom interne',
      description: 'Pour s’y retrouver dans Studio et dans l’Admin (ex. « Saison verte 2027 »). Le pourcentage se règle dans Admin > Promotions.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'kind',
      type: 'string',
      title: 'Type d’offre',
      options: {
        list: [
          { title: 'Offre spéciale', value: 'special' },
          { title: 'Réduction', value: 'discount' },
          { title: 'Forfait', value: 'package' },
          { title: 'Promotion saisonnière', value: 'seasonal' },
        ],
        layout: 'radio',
      },
      initialValue: 'discount',
    }),
    defineField({
      name: 'showPercent',
      type: 'boolean',
      title: 'Afficher le pourcentage de réduction sur le site',
      description: 'Désactivé : le site affiche « Tarif spécial » sans annoncer de pourcentage (recommandé tant que les tarifs promotionnels ne sont pas fixés). Le pourcentage réglé dans l’Admin reste interne.',
      initialValue: false,
    }),
    defineField({ name: 'image', type: 'image', title: 'Visuel', options: { hotspot: true }, fields: [{ name: 'alt', type: 'string', title: 'Texte alternatif' }] }),
    defineField({
      name: 'circuits',
      type: 'array',
      title: 'Circuits concernés',
      description: 'Vide = valable pour tous les circuits.',
      of: [{ type: 'string' }],
      options: { list: CIRCUITS },
    }),
    defineField({ name: 'startDate', type: 'date', title: 'Début de l’offre' }),
    defineField({ name: 'endDate', type: 'date', title: 'Fin de l’offre', description: 'L’offre disparaît du site après cette date.' }),
    defineField({
      name: 'travelStart',
      type: 'date',
      title: 'Départs éligibles à partir du',
      description: 'Le tarif spécial ne s’applique dans l’estimation du devis que pour un départ dans cette période. Vide = sans limite.',
    }),
    defineField({ name: 'travelEnd', type: 'date', title: 'Départs éligibles jusqu’au' }),
    defineField({ name: 'sortOrder', type: 'number', title: 'Ordre d’affichage', initialValue: 0 }),
    defineField(localized('fr', 'Français') as never),
    defineField(localized('en', 'English') as never),
    defineField(localized('it', 'Italiano') as never),
  ],
  orderings: [{ title: 'Ordre d’affichage', name: 'sort', by: [{ field: 'sortOrder', direction: 'asc' }] }],
  preview: {
    select: { title: 'internalName', subtitle: 'fr.title', media: 'image', end: 'endDate' },
    prepare({ title, subtitle, media, end }: any) {
      return { title: title || 'Promotion', subtitle: [subtitle, end ? `jusqu’au ${end}` : ''].filter(Boolean).join(' · '), media }
    },
  },
}
