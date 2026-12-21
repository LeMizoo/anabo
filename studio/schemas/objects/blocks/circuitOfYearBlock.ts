/**
 * Bloc « Circuit de l'année » (21/12/2026) : place, dans la page, la carte du circuit choisi
 * dans Paramètres du site > Marketing > Circuit de l'année. N'affiche rien si aucun circuit n'est choisi.
 */
export default {
  name: 'circuitOfYearBlock',
  title: 'Circuit de l’année',
  type: 'object',
  fields: [
    {
      name: 'note',
      type: 'string',
      title: 'Note pour vous (non affichée)',
      description: 'Le circuit, sa photo et ses textes se choisissent dans Paramètres du site > Marketing > Circuit de l’année. Ce bloc décide seulement de sa place dans la page.',
    },
    { name: 'settings', type: 'blockSettings', title: 'Réglages de la section' },
  ],
  preview: {
    select: { hidden: 'settings.hidden' },
    prepare: () => ({ title: 'Circuit de l’année', subtitle: 'Réglé dans Paramètres du site > Marketing' }),
  },
}
