import { defineField } from 'sanity'

export default {
  name: 'blockSettings',
  title: 'Réglages du bloc',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: 'anchorId',
      type: 'string',
      title: 'Ancre (lien interne)',
      description: 'Ex. « avis » permet un lien vers /fr#avis. Lettres minuscules et tirets.',
      validation: (Rule) =>
        Rule.regex(/^[a-z0-9-]*$/, { name: 'ancre' }).error('Minuscules, chiffres et tirets seulement'),
    }),
    {
      name: 'background',
      type: 'string',
      title: 'Fond',
      options: {
        list: [
          { title: 'Blanc', value: 'white' },
          { title: 'Beige', value: 'cream' },
          { title: 'Bleu foncé', value: 'navy' },
        ],
        layout: 'radio',
      },
      initialValue: 'white',
    },
    {
      name: 'spacing',
      type: 'string',
      title: 'Espacement vertical',
      options: {
        list: [
          { title: 'Compact', value: 'sm' },
          { title: 'Normal', value: 'md' },
          { title: 'Large', value: 'lg' },
        ],
        layout: 'radio',
      },
      initialValue: 'md',
    },
    {
      name: 'contentWidth',
      type: 'string',
      title: 'Largeur horizontale du contenu',
      options: {
        list: [
          { title: 'Standard', value: 'standard' },
          { title: 'Large', value: 'wide' },
          { title: 'Pleine largeur', value: 'full' },
        ],
        layout: 'radio',
      },
      initialValue: 'standard',
    },
    {
      name: 'columns',
      type: 'string',
      title: 'Nombre de colonnes (blocs en grille)',
      description: 'Points forts, engagements, cartes, avis en grille, offres. Sur téléphone : toujours une colonne. Vide = disposition d’origine.',
      options: {
        list: [
          { title: '1', value: '1' },
          { title: '2', value: '2' },
          { title: '3', value: '3' },
          { title: '4', value: '4' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
    },
    {
      name: 'estimateButton',
      type: 'string',
      title: 'Bouton « Estimated price » sous cette section',
      description: 'Ouvre la demande de devis. Sans effet dans une bannière (Hero) : elle a déjà ce bouton.',
      options: {
        list: [
          { title: 'Aucun', value: 'none' },
          { title: 'À gauche', value: 'left' },
          { title: 'Au centre', value: 'center' },
          { title: 'À droite', value: 'right' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
    },
    { name: 'hidden', type: 'boolean', title: 'Masquer ce bloc (sans le supprimer)', initialValue: false },
  ],
}