# Ce qui se modifie dans Sanity Studio, et ce qui ne s'y modifie pas

État au 3 décembre 2026. Une modification faite dans Studio apparaît sur le site en quelques minutes, sans déploiement.

## 1. Modifiable dans Sanity Studio

### Pages (FR, EN, IT) : accueil, circuits, Madagascar, galerie, conseils, à propos, FAQ, sur mesure…
- Titre, adresse (slug), langue, type de page.
- SEO : titre, description, image de partage.
- Image principale et son texte alternatif.
- Accroche et résumé des cartes « Idées de circuits ».
- Circuits :
  - étapes du parcours (frise),
  - distance totale (km), utilisée par le calcul du carburant,
  - durées par étape.
- Tous les blocs de contenu : ajout, suppression, ordre, masquage, ancre.
  - Hero : titre, sous-titre (la 1re ligne s'affiche en italique), image, bouton.
  - Texte + image : programmes « Jour N », étapes et km écrits dans le texte, bouton.
  - Cartes : dont les tarifs des véhicules (« 4x4 SUV — 60 € / jour »).
  - Points forts, engagements, alternance.
  - Galeries : galerie, puzzle et diaporama « Madagascar en images », bandeau défilant.
  - Carrousel 3D, appel à l'action, FAQ, avis, vidéo, titre.
  - Formulaire de contact, formulaire « sur mesure », widget Tripadvisor.
- Couleurs et tailles des titres de bloc.

### Paramètres du site
- Nom, slogan et description, dans les 3 langues. La description est celle du pied de page.
- Logo (taille, opacité) et favicon.
- En-tête : afficher ou masquer le logo, le menu, le choix de langue, le bouton de thème ; en-tête fixe.
- Pied de page : afficher ou masquer chaque colonne.
- Coordonnées :
  - e-mail, téléphone, WhatsApp,
  - nom et e-mail du chauffeur-guide,
  - adresse,
  - bouton WhatsApp flottant.
- Réseaux sociaux.
- Vidéos « À découvrir » des pages circuits.
- **Nouveau, onglet « Accueil – Vonjy »** :
  - badge du hero (« Local & experienced. »),
  - surtitre, titre, texte et bouton de la présentation de Vonjy,
  - photo de Vonjy avec son cadrage (point focal) et son texte alternatif.

  Un champ laissé vide garde le texte actuel. Il faut redéployer Studio une fois pour voir cet onglet.

### Avis clients
Nom, texte, photo, note.

## 2. Modifiable ailleurs que dans Sanity : Admin du site (/admin)

C'est voulu : ce sont des données de gestion, pas du contenu.
- Prix et forfaits.
- Véhicules et flotte (5 Prado, 3 Starex).
- Carburant (prix au litre, consommation).
- Retours à vide (jours et distances).
- Conditions de paiement : acompte, moyen de paiement, titulaire. Ces valeurs s'affichent aussi sur la page « Conditions de paiement ».
- Demandes de devis, comptes clients, comptabilité.

## 3. Non modifiable aujourd'hui (écrit dans le code)

| Élément | Où c'est aujourd'hui | Peut passer dans Sanity ? |
|---|---|---|
| Menu de l'en-tête et du pied de page (liens, ordre, libellés), bouton « Demander un devis » | code + fichiers de traduction | Oui, facilement (priorité 1) |
| Identité légale : raison sociale, NIF, STAT, adresse du siège | `lib/contact.ts` | Oui, facilement (priorité 1) |
| Textes des pages juridiques : annulation, confidentialité, CGU, avertissement, paiement, cookies | `lib/legal-pages.ts` | Oui, avec le texte actuel en secours (priorité 2) |
| Boutons « Contactez-moi / Écrivez-moi », message WhatsApp pré-rempli, objet de l'e-mail | composant `ContactMeButtons` | Oui (priorité 2) |
| Libellés des pages circuit : « Durée », « Étapes », « Formule : voyage privé avec chauffeur-guide », « Sur cette page »… | fichiers de traduction | Possible, mais peu utile |
| My Way, Mon compte, suivi de demande, formulaires de devis, estimation, messages d'erreur | code + fichiers de traduction | Déconseillé : ces textes sont liés au fonctionnement |
| E-mails envoyés aux clients et à l'équipe | `lib/email.ts` | Possible plus tard |
| Bandeau cookies, page 404, textes de secours du référencement | fichiers de traduction | Possible, peu utile |
| Charte graphique : couleurs, polices, formes des boutons, animations (4x4 sur les ondes) | code (CSS) | Non recommandé : risque de casser l'harmonie |

### Champs présents dans Studio mais sans effet

- **Typographie** (Paramètres du site) et **« Police du titre / sous-titre »** dans les blocs. La charte impose Outfit et Fraunces, donc le choix d'une autre police ne change rien à l'écran.
- Deux solutions : masquer ces champs pour éviter la confusion, ou rendre les polices réellement réglables.

## 4. Proposition pour tout rendre modifiable sans rien casser

Le principe est le même partout : chaque nouveau champ Sanity est **optionnel**. Tant qu'il est vide, le site affiche le texte actuel. Une erreur de saisie ne peut donc pas casser une page.

1. **Fait** : présentation de Vonjy et badge de l'accueil.
2. Menu de l'en-tête et du pied de page, avec les liens juridiques.
3. Identité légale : un seul endroit, repris dans les pages juridiques, le pied de page et les données de référencement.
4. Pages juridiques en texte enrichi, dans les 3 langues.
5. Boutons « Contactez-moi / Écrivez-moi » et message WhatsApp.
6. Masquer les champs de police inutiles, ou les brancher.

Les textes liés au fonctionnement (formulaires, My Way, e-mails) restent de préférence dans le code. Une faute de frappe ne peut alors jamais bloquer une demande de devis.
