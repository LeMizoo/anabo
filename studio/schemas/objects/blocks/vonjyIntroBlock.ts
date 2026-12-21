/**
 * Bloc « Présentation de Vonjy » (21/12/2026) : photo, textes, deux petites cartes et boutons,
 * modifiable directement dans la page Accueil de chaque langue (remplace l'onglet « Accueil – Vonjy » des Paramètres du site).
 * Un champ vide garde le texte d'origine du site.
 */
export default {
  name: 'vonjyIntroBlock',
  title: 'Présentation de Vonjy',
  type: 'object',
  fields: [
    { name: 'photo', type: 'image', title: 'Photo de Vonjy', options: { hotspot: true }, description: 'Cliquer sur l’image pour placer le point focal (le visage reste visible sur tous les écrans).' },
    { name: 'photoAlt', type: 'string', title: 'Texte alternatif de la photo' },
    { name: 'eyebrow', type: 'string', title: 'Surtitre', description: 'Ex. « Chauffeur Guide Malagasy »' },
    { name: 'title', type: 'string', title: 'Titre' },
    { name: 'text', type: 'text', rows: 5, title: 'Texte de présentation' },
    { name: 'highlight1', type: 'string', title: 'Point fort – carte 1', description: 'Petite carte sous le texte (une phrase courte).' },
    { name: 'highlight2', type: 'string', title: 'Point fort – carte 2' },
    { name: 'profileLinkLabel', type: 'string', title: 'Lien vers le profil du chauffeur-guide', description: 'Ex. « Voir mon profil de chauffeur-guide »' },
    { name: 'linkLabel', type: 'string', title: 'Bouton vers « À propos »', description: 'Ex. « Rencontrez-moi »' },
    { name: 'settings', type: 'blockSettings', title: 'Réglages de la section' },
  ],
  preview: {
    select: { title: 'title', media: 'photo' },
  },
}
