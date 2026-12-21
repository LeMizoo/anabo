/**
 * Bloc « Mini-FAQ de l'accueil » (21/12/2026) : place, dans la page, les trois questions courtes de l'accueil.
 * Les questions elles-mêmes restent dans le code (fichiers de traduction) ; la FAQ complète est le bloc « FAQ ».
 */
export default {
  name: 'homeFaqBlock',
  title: 'Mini-FAQ (3 questions)',
  type: 'object',
  fields: [
    {
      name: 'note',
      type: 'string',
      title: 'Note pour vous (non affichée)',
      description: 'Ce bloc décide seulement de la place des trois questions courtes de l’accueil. Pour changer les questions, demander au développeur.',
    },
    { name: 'settings', type: 'blockSettings', title: 'Réglages de la section' },
  ],
  preview: {
    prepare: () => ({ title: 'Mini-FAQ (3 questions)', subtitle: 'Questions courtes de l’accueil' }),
  },
}
