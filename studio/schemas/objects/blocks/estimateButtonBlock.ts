/**
 * Bloc « Bouton Estimated price » (29/12/2026) : bouton seul, à glisser entre deux sections de n'importe quelle page.
 * Il ouvre la demande de devis. Texte du bouton : Textes du site > quoteBar > estimatedPrice.
 */
export default {
  name: 'estimateButtonBlock',
  title: 'Bouton « Estimated price »',
  type: 'object',
  fields: [
    {
      name: 'align',
      type: 'string',
      title: 'Position',
      options: {
        list: [
          { title: 'À gauche', value: 'left' },
          { title: 'Au centre', value: 'center' },
          { title: 'À droite', value: 'right' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'center',
    },
    {
      name: 'circuitSlug',
      type: 'string',
      title: 'Circuit déjà choisi (facultatif)',
      description: 'Adresse du circuit, ex. sud-et-rn7. Vide : sur la page d’un circuit, ce circuit ; ailleurs, le voyageur choisit.',
      validation: (Rule: any) => Rule.regex(/^[a-z0-9-]*$/, { name: 'adresse' }).error('Minuscules, chiffres et tirets seulement'),
    },
    { name: 'settings', type: 'blockSettings', title: 'Réglages de la section' },
  ],
  initialValue: { align: 'center', settings: { spacing: 'sm' } },
}
