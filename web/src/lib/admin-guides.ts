/**
 * Guides repliables affichés en haut de chaque page de l'Admin (composant AdminPageGuide).
 * Un guide par page : à quoi sert la page, ce qu'on y voit, ce qu'on peut y faire.
 */

export type AdminGuide = {
  title: string
  intro: string
  sections: { heading: string; items: string[] }[]
  /**
   * Nouveautés de la page (date AAAA-MM-JJ). À renseigner À CHAQUE modification de la page qui change son guide :
   * l'Admin affiche alors « Nouveau » sur le guide et un point orange dans le menu, jusqu'à ce que
   * l'utilisateur ouvre le guide (mémorisé sur l'appareil), et au plus NEWS_DAYS jours.
   */
  news?: { date: string; items: string[] }
}

/** Durée pendant laquelle une nouveauté est signalée. */
export const NEWS_DAYS = 30

const GUIDES: Record<string, AdminGuide> = {
  dashboard: {
    title: 'Tableau de bord',
    intro: 'Vue d’ensemble de l’activité : ce qui demande votre attention aujourd’hui et les chiffres des derniers mois.',
    news: { date: '2026-12-29', items: [
      'Menu plus court : une entrée par sujet. Les pages proches sont réunies, et vous passez de l’une à l’autre avec les onglets en haut de la page.',
      '« Aujourd’hui » : Tableau de bord et À valider. « Clients et témoignages » : Clients et Témoignages. « Comptabilité et tarifs » : Comptabilité, Paiement et acompte, Promotions. « Réglages » : Mon compte, Utilisateurs, Pages à aligner, Applications Android.',
      'En bas du menu, « Langue, thème, liens » : langue, thème, installation sur l’appareil, Sanity Studio, Webmail et cPanel. Le choix Simple / Avancé n’existe plus : le menu est simple pour tout le monde.',
      'Tableau de bord : d’abord ce qui attend une réponse et les prochains départs. Les compteurs et les graphiques sont repliés dans « Chiffres et statistiques ».',
      'La barre du haut garde trois chiffres : à répondre, à relancer, départs à 60 jours. La protection du clic droit est maintenant dans Réglages, page Mon compte.',
      'Les onglets restent figés en haut de l’écran pendant que vous descendez dans la page : plus besoin de remonter pour en changer. Sur téléphone, faites-les glisser de côté.',
    ] },
    sections: [
      { heading: 'Ce que vous voyez', items: [
        '« Chiffres et statistiques » (un clic l’ouvre) : total des demandes, demandes du mois, nouvelles demandes à traiter, taux de conversion (demandes confirmées), puis les graphiques.',
        'D’abord les listes du jour : demandes à répondre, devis à relancer (envoyés depuis plus de 7 jours sans réponse), départs des 60 prochains jours, et l’alerte quand des voyages se chevauchent.',
        'Les graphiques : demandes par mois, par statut (Terminé compris), par prestation et par origine (12 derniers mois).',
      ] },
      { heading: 'Ce que vous pouvez faire', items: [
        'Cliquer sur une demande pour ouvrir sa fiche.',
        'Ouvrir le Planning, ou ajouter un chauffeur de renfort quand deux voyages se chevauchent.',
        'Pour le travail du jour, l’onglet « À valider » regroupe tout ce qui attend un clic.',
      ] },
      { heading: 'Partout dans l’Admin', items: [
        'La cloche : le nombre d’actions à faire et leur liste (nouvelles demandes, devis à envoyer ou à relancer, chevauchements, acomptes, documents reçus, e-mails refusés, voyages à archiver, pages à aligner dans Sanity). Sur téléphone, elle est en haut de l’écran.',
        'La recherche rapide : Ctrl+K (⌘K sur Mac), le bouton « Rechercher » de la barre du haut ou la loupe sur téléphone ; ↑ ↓ pour choisir, Entrée pour ouvrir la fiche.',
        'La langue et le thème (Clair, Sombre ou Auto) : en bas du menu, « Langue, thème, liens ». Le choix est mémorisé sur chaque appareil.',
        'Les messages de confirmation en bas de l’écran après une action : ils disparaissent seuls après quelques secondes.',
        'La flèche ↑ en bas à droite (après un peu de défilement) : revient en haut de la page.',
        'La mise à jour automatique : la page se met à jour toute seule toutes les 2 minutes et quand vous revenez sur l’Admin (application rouverte, onglet retrouvé), sauf pendant une saisie : champ en cours, texte tapé ou case cochée pas encore enregistrés, fenêtre ouverte. Le bouton ↻ (barre du haut, ou en haut de l’écran sur téléphone) met à jour tout de suite ; si une saisie n’est pas enregistrée, il demande d’abord confirmation.',
        'Hors ligne : les pages déjà ouvertes sur l’appareil restent consultables pendant 7 jours (jamais la Comptabilité, Mon compte, les documents des clients ni les PDF). Une page jamais ouverte affiche « Pas de connexion internet » avec la liste des pages disponibles. Tout est effacé de l’appareil à la déconnexion : pensez à vous déconnecter sur un appareil prêté ou partagé.',
        'La barre du haut (toujours visible) : la saison en cours à Madagascar (sèche d’avril à octobre, des pluies de novembre à mars) et trois chiffres à suivre : à répondre, à relancer, départs à 60 jours. Cliquez sur un chiffre pour ouvrir la liste.',
        'Les compteurs du menu et des onglets : le nombre de dossiers, de témoignages ou de pages qui attendent votre clic.',
        'Le point orange dans le menu (et sur le bouton ☰ du téléphone) : une page a changé. Sur cette page, le guide est encadré en orange avec « Nouveau » ; ouvrez-le pour lire les nouveautés, le point disparaît alors (mémorisé sur chaque appareil, pendant 30 jours au plus).',
        'Les onglets, figés en haut de la page : les autres pages du même sujet (par exemple Clients · Témoignages). Sur téléphone, faites-les glisser de côté.',
        'Le guide repliable en haut de chaque page (celui-ci), et « Installer sur l’appareil » dans « Langue, thème, liens », en bas du menu.',
      ] },
    ],
  },
  'a-valider': {
    title: 'À valider',
    news: { date: '2026-12-30', items: [
      'Le compteur correspond à la liste : les voyages déjà terminés ne sont plus comptés dans « Acomptes en attente ».',
      '« À valider » est maintenant un onglet de l’entrée « Aujourd’hui », à côté du Tableau de bord. Les règles automatiques sont repliées sous le titre.',
      'Les pages Sanity à aligner dans les autres langues ont leur propre page, « Pages à aligner », dans Réglages.',
    ] },
    intro: 'La liste de tout ce qui attend votre clic. La plateforme prépare, vous validez : aucun e-mail ne part au client sans votre bouton.',
    sections: [
      { heading: 'Les rubriques', items: [
        'E-mails refusés (en rouge, s’il y en a) : la messagerie du client a refusé notre e-mail (adresse inexistante, boîte pleine) ou l’a signalé comme spam. Les e-mails automatiques sont arrêtés pour ce client. « WhatsApp » demande la bonne adresse au client ; « Corriger l’adresse » ouvre la fiche.',
        'À relancer (en orange, s’il y en a) : demandes sans date de départ ni montant, sans nouvelles depuis 7 jours. Un e-mail de relance est déjà parti automatiquement (ce qui manque, dans la langue du client). Le bouton WhatsApp ouvre le même message déjà rédigé ; après une relance de votre part, cliquez sur « J’ai relancé ».',
        'Devis à préparer : montant calculé et texte du devis (automatique, ou modifié par l’équipe). Dès que le montant est validé, « Valider et envoyer » envoie le devis au client ; « Modifier » ouvre la fiche.',
        'Acomptes attendus : voyages confirmés dont l’acompte n’est pas encore reçu. « Enregistrer un paiement » ouvre la saisie du paiement et du reçu.',
        'Documents reçus des clients : pièces envoyées par le client, à consulter.',
        'Voyages terminés : à archiver quand tout est réglé (solde, indemnité du chauffeur).',
      ] },
      { heading: 'Règles automatiques', items: [
        'Une demande Nouveau, Contacté ou Devis envoyé dont la date de départ est passée sans confirmation est classée « Perdu » le lendemain du départ (aucun message au client, note dans l’historique).',
        'Pour relancer une telle demande : changez d’abord les dates du voyage, puis le statut.',
        'Voyage confirmé dont le retour est passé : statut « Terminé » le lendemain, et lettre de remerciement envoyée automatiquement au client, une seule fois, dans sa langue (notée au journal).',
        'Une demande sans date de départ ni montant passe « à relancer » après 7 jours sans échange : un e-mail de relance part automatiquement, une seule fois, et c’est noté au journal. Sans réponse, elle passe « Perdu » automatiquement après 30 jours (note dans l’historique). Chaque relance notée par l’équipe, échange au journal ou modification de la fiche repart pour 30 jours.',
      ] },
    ],
  },
  traductions: {
    title: 'Pages à aligner',
    news: { date: '2026-12-30', items: [
      'Nouvelle rubrique « À vérifier » : les différences repérées entre les langues (photos, descriptions, blocs masqués), page par page, avec les liens vers Studio. Une fois la page corrigée, cliquez sur « C’est corrigé ».',
      'Nouvelle page : toutes les pages du site (Sanity) et la date de publication de chaque langue. En tête, les pages à aligner : une modification (texte, image, bloc ajouté, déplacé ou masqué) faite dans une langue et pas dans les autres ; un clic ouvre la bonne version dans Studio.',
      '« Rien à reporter » cliqué par erreur : dans « Toutes les pages », « Remettre à aligner » sous l’état de la page.',
      'Nouveau bouton « Préparer l’alignement automatique » : la dernière modification (photos, blocs ajoutés, retirés, déplacés ou masqués, réglages) est reportée dans un brouillon de chaque autre langue ; les textes à traduire et ce qui reste à faire à la main sont listés dessous. Rien n’est publié : relisez dans Studio, traduisez, puis Publish.',
      'E-mail chaque matin à contact@anabo.mg tant qu’il reste des pages à aligner : la liste des pages, les liens vers Studio et ce qu’il faut faire. Le premier e-mail explique aussi comment lire contact@anabo.mg dans Gmail.',
    ] },
    intro: 'Chaque page du site existe en Français, English et Italiano dans Sanity Studio. Cette page montre celles qui ont été modifiées dans une langue (texte, image, bloc ajouté, déplacé ou masqué) et pas encore dans les autres, puis l’état de toutes les pages.',
    sections: [
      { heading: 'Les rubriques', items: [
        'À aligner (en bleu) : pages modifiées dans une langue depuis plus d’une heure, pas encore dans les autres. « Voir … (modifiée) » montre ce qui a changé ; « Ouvrir … dans Studio » mène à la version à mettre à jour : faites la même modification puis Publish, la ligne disparaît d’elle-même.',
        '« Rien à reporter » : la modification ne concernait qu’une langue (une faute de frappe, une photo propre à cette langue). La ligne passe dans « Toutes les pages » ; elle revient à la prochaine modification de la page, ou tout de suite avec « Remettre à aligner » (en cas d’erreur).',
        'À vérifier (en violet, s’il y en a) : des différences repérées entre les langues, par exemple une photo ou une description à revoir. Ouvrez la page dans Studio, corrigez, Publish, puis cliquez sur « C’est corrigé ».',
        'En cours (en orange, s’il y en a) : pages modifiées il y a moins d’une heure. Sans nouvelle publication des autres langues, elles passent dans « À aligner ».',
        'Toutes les pages : pour chaque langue, la date de la dernière publication (un clic ouvre la version dans Studio). En couleur : la langue à mettre à jour.',
      ] },
      { heading: 'Alignement automatique', items: [
        'Seule référence : la dernière modification. La version modifiée est comparée à ce qu’elle était quand l’autre langue a été publiée pour la dernière fois ; seule cette différence est reportée, rien d’autre de la page.',
        'Reporté tel quel : ce qui était identique dans les deux langues (photo, masquage d’un bloc, réglages, liens, chiffres), les blocs ajoutés (texte encore dans la langue d’origine, à traduire), retirés ou déplacés.',
        'À traduire : un texte modifié (il est différent dans chaque langue). Aucune traduction automatique pour l’instant.',
        'À faire à la main : un bloc sans équivalent dans l’autre langue, ou une photo propre à cette langue. Les blocs sont reliés par une même photo, ou par leur place quand la page a la même suite de blocs dans les deux langues.',
        'Tout part dans un brouillon : relisez-le dans Studio (« Ouvrir le brouillon »), traduisez, puis Publish. Préparer une deuxième fois ne crée pas de doublon.',
      ] },
      { heading: 'Les états', items: [
        'Alignée : les langues ont été publiées ensemble. À aligner, En cours : voir plus haut. Rien à reporter : noté par l’équipe. Écart ancien : versions publiées à des dates différentes avant le début du suivi (21/12/2026), sans alerte.',
        'Les pages à aligner sont aussi signalées par le compteur bleu du menu, la cloche, le rappel du matin et un e-mail à contact@anabo.mg chaque matin (8 h, heure de Madagascar) tant qu’il en reste, avec ce qu’il faut faire.',
      ] },
    ],
  },
  'demandes-nouvelle': {
    title: 'Nouveau dossier',
    intro: 'Créer une demande à la main, pour un client qui vous a contacté par WhatsApp, téléphone, e-mail ou de vive voix.',
    sections: [
      { heading: 'Comment faire', items: [
        'Renseignez le client (nom, téléphone, e-mail si vous l’avez), la prestation, le circuit ou le besoin, les dates et le nombre de voyageurs.',
        'Indiquez l’origine du contact : elle sert aux statistiques du tableau de bord.',
        'Après l’enregistrement, la fiche s’ouvre : calculez le montant, préparez le devis et suivez le dossier comme une demande arrivée par le site.',
        'L’adresse e-mail est contrôlée : une adresse dont le domaine n’existe pas est refusée, avec la correction proposée (par exemple gmail.com au lieu de gmail.con).',
        'Sans e-mail, rien n’est envoyé automatiquement : partagez le lien client par WhatsApp.',
      ] },
    ],
  },
  'verifier-emails': {
    title: 'Vérifier les adresses e-mail',
    intro: 'Contrôle les adresses des clients sans leur envoyer aucun message.',
    sections: [
      { heading: 'Comment faire', items: [
        'Choisissez les demandes en cours ou toutes (archives comprises), puis « Lancer la vérification ».',
        'La plateforme contrôle le format, repère les fautes de frappe courantes (gmial.com, hotmial.fr…), vérifie que le domaine peut recevoir des e-mails et signale les adresses déjà refusées lors d’un envoi.',
        'Pour chaque adresse à regarder : « WhatsApp » demande au client de confirmer son adresse ; « Corriger » ouvre la fiche avec l’adresse proposée.',
      ] },
      { heading: 'À savoir', items: [
        'Sans envoi, on ne peut pas savoir si la boîte elle-même existe (faute dans le nom avant le @). Si un e-mail est refusé plus tard, la demande passe automatiquement en « E-mail invalide ».',
        '« Non vérifiable » : le service DNS n’a pas répondu ; réessayez plus tard.',
        'Sur une fiche, le bouton « Vérifier l’e-mail » fait le même contrôle pour un seul client.',
      ] },
    ],
  },
  'demandes-fiche': {
    title: 'Fiche d’une demande',
    news: { date: '2026-12-29', items: [
      'Nouveau bouton « Renvoyer le devis au client » (sous le texte du devis, statut « Devis envoyé ») : après une correction, le client reçoit le même lien et le devis PDF à jour.',
      'Voyage modifié après l’accord du client : le planning, le statut « Terminé », la lettre de remerciement, le programme PDF et le montant calculé suivent les nouvelles dates. La première acceptation reste la référence pour l’annulation.',
      'My Way et la page de suivi montrent au client son voyage avant (compte à rebours, acompte, valise), pendant (étape du jour et du lendemain) et après. L’étape du jour vient du programme personnalisé : cochez « Visible par le client » avant le départ.',
      'Un client qui a payé, même une partie de l’acompte, n’est plus jamais classé « Perdu » automatiquement.',
      'Montant recalculé : les kilomètres des extensions sont gardés, et un changement de circuit est pris en compte.',
      '« Dates : pas encore fixées, à choisir avec le client » dans le message : le voyageur a coché cette case dans le formulaire du site.',
      'En haut de la fiche, la carte « Étape en cours » : les 6 étapes du dossier (préciser la demande, chiffrer, envoyer le devis, accord du client, acompte, voyage et solde) et un seul bouton pour l’étape à faire maintenant. Elle remplace « Prochaines actions » ; les autres actions en attente sont dessous.',
      'Sans circuit ni dates : la carte vous propose d’appeler le client (son numéro, la langue à parler, les questions à poser, seulement ce qui manque). Pas de réponse : un message WhatsApp déjà rédigé dans sa langue. Puis « Noter l’appel au journal » et « Saisir circuit et dates ».',
      'Rubrique 05 : « E-mails envoyés au client », le contenu exact de chaque e-mail parti de la plateforme pour cette demande (cliquez pour le lire). Copie conservée à partir du 18/12/2026.',
      'Rubrique 02 : nouveau bloc « Programme personnalisé ». Partez des jours d’un circuit, retirez, ajoutez, dupliquez ou déplacez des jours, retouchez les textes : la plateforme fabrique un PDF dans la langue du client (dates, parcours, parcs, montant détaillé).',
      'Cochez « Visible par le client » : le programme apparaît dans « Mes documents » de sa page de suivi et part avec l’e-mail du devis.',
      'Programme : la durée demandée par le client s’affiche en tête (dates, durée retenue, ou repérée dans son message), et le programme d’un circuit s’affiche dès qu’on le choisit, avant de reprendre ses jours. Un compteur indique l’écart avec la demande.',
      'Texte du devis automatique : il se réécrit à chaque changement de la fiche (circuit, dates, durée, montant, programme). « Modifier le texte du devis » reste possible ; si la fiche change ensuite, « Reprendre le texte automatique » le remet à jour. Il est figé à l’envoi.',
      'Préparation du voyage : le formulaire reste fermé, bouton « Modifier la préparation ».',
      'Guide de chaque page : « Afficher le guide » en haut, « Masquer le guide » à la fin.',
      'Rubrique 02 : nouveau bloc « Honorer la demande » (durée, dates, voyageurs et véhicule, centres d’intérêt, budget, offre, message) avec le champ « Jours demandés par le client ». Rubrique réordonnée : la demande, Honorer la demande, Préparation, Programme, Estimation, Négociation, puis le devis et son envoi.',
    ] },
    intro: 'Tout le dossier d’un client sur une seule page : le voyage, le devis, les paiements, les documents, les échanges, le chauffeur et le véhicule.',
    sections: [
      { heading: 'En haut, toujours visible', items: [
        'Client, statut, référence, résumé du voyage, montant, reste à payer, chauffeur.',
        'Boutons WhatsApp, Appeler, E-mail. Sur téléphone, Imprimer, Devis PDF et Archiver sont dans « Autres actions ».',
        'Bouton « Vérifier l’e-mail » : contrôle l’adresse sans rien envoyer (format, faute de frappe, domaine) et propose la correction.',
        'Bouton « Classer en test » (sur téléphone : dans « Autres actions ») : pour une demande d’essai. Elle est conservée, mais sort des listes, du tableau de bord, de la comptabilité, des fiches clients et des relances. « Retirer des tests » en refait une vraie demande. Classez chaque essai dès qu’il est terminé : avant, il se comporte comme une vraie demande (notification, e-mail à l’équipe, relances automatiques).',
        'Badge rouge « E-mail invalide » : nos e-mails n’arrivent pas chez le client. Un encadré rouge explique pourquoi, propose WhatsApp et permet de corriger l’adresse (la plateforme vérifie que le domaine existe). Une fois corrigée, les e-mails automatiques reprennent et vous pouvez renvoyer le devis.',
      ] },
      { heading: 'Les 7 rubriques', items: [
        '01 Vue d’ensemble : prochaines actions, résumé, changement de statut (« Devis envoyé » et « Confirmé » préviennent le client par e-mail). Un voyage terminé affiche « Terminé » ; « Corriger le statut » reste possible en cas d’erreur.',
        '02 Voyage et devis, dans l’ordre du traitement : la demande du client, « Honorer la demande », préparation du voyage, programme personnalisé (PDF), estimation détaillée, négociation, puis le texte du devis (rédigé automatiquement, modifiable) et son envoi.',
        '03 Paiements et comptabilité : le montant total et sa ventilation (location, indemnité, carburant, autres frais), le montant calculé par la plateforme, les paiements et reçus, l’indemnité du chauffeur.',
        '04 Documents : pièces du client et documents envoyés.',
        '05 Échanges et client : journal des échanges, notes privées, fiche client.',
        '06 Organisation : véhicule et chauffeur. Choisir un véhicule affecte son chauffeur titulaire ; vous pouvez mettre un autre chauffeur (renfort) à tout moment. Les véhicules et chauffeurs libres aux dates du voyage s’affichent en premier.',
        '07 Informations administratives : prestation, origine, historique, opérations sensibles.',
      ] },
      { heading: 'Ce que la plateforme fait seule (noté au journal, rubrique 05)', items: [
        '« Règle automatique » : demande classée « Perdu » (date de départ dépassée sans confirmation, ou 30 jours sans nouvelles). Jamais si le client a déjà payé.',
        '« Relance automatique » : e-mail envoyé au client après 7 jours sans nouvelles, pour une demande sans date de départ ni montant. Un encadré orange l’annonce dans la vue d’ensemble.',
        '« Lettre de remerciement » : envoyée au client le lendemain du retour, une seule fois.',
        '« Contrôle e-mail » : adresse refusée par la messagerie du client, ou adresse corrigée par l’équipe.',
        'Si un envoi échoue, la note le dit : prévenez alors le client vous-même par WhatsApp ou téléphone.',
      ] },
      { heading: 'Honorer la demande', items: [
        'Chaque souhait du client face à notre proposition. Vert : honoré ; orange : à faire. Compteur « 5 / 7 points honorés ».',
        'Vérifiés tout seuls : la durée (jours demandés face au programme, sinon à la durée retenue), les dates, les voyageurs et le véhicule, le budget par personne (montant du devis divisé par le nombre de voyageurs).',
        'À cocher par vous : centres d’intérêt pris en compte, offre demandée appliquée ou expliquée, message relu.',
        'Jours demandés par le client : saisissez le nombre qu’il a proposé. La plateforme le pré-remplit d’après ses dates ou son message (ex. « 14 days ») : « Enregistrer » le confirme.',
        'Avant « Valider et envoyer », un rappel liste les points encore ouverts (l’envoi reste possible).',
      ] },
      { heading: 'Programme personnalisé (pas à pas)', items: [
        '1. Rubrique 02 > « Préparer le programme ». En tête : la durée demandée par le client. Choisissez un circuit : son programme s’affiche aussitôt (nombre de jours, liste). « Reprendre ces jours » les ajoute, dans la langue du client.',
        '2. Le compteur compare le programme à la demande du client. Retirez les jours qui ne conviennent pas (corbeille), déplacez-les (flèches), dupliquez un jour pour deux nuits au même endroit, ajoutez les jours d’un autre circuit ou un jour vide.',
        '3. Retouchez les lieux et les textes : par exemple, enlevez une phrase qui parle d’un lieu retiré. Donnez un titre (ex. « Oiseaux et photo – 14 jours ») et, si vous voulez, un mot d’introduction.',
        '4. « Enregistrer le programme », puis « Voir le programme PDF » pour le relire. Les dates suivent la date de départ de la demande ; le montant est celui de la rubrique 03 (sinon l’estimation de la plateforme), toujours détaillé.',
        '5. Quand il est prêt : cochez « Visible par le client » et enregistrez. Il part avec l’e-mail du devis et reste dans « Mes documents » du client.',
      ] },
      { heading: 'Montant du devis', items: [
        'Total = A + B. A = jours du devis × (location du véhicule + indemnité du chauffeur 30 €). B = carburant : (distance du circuit + retour à vide + 200 km) × 16 L/100 km × prix du litre, converti au taux « 1 € = … Ar » de Parc et chauffeurs.',
        'Une promotion active réduit seulement la part A (de 1 à 12 %), jamais le carburant.',
        'Les droits d’accès aux visites et entrées de parcs sont à la charge du client.',
      ] },
    ],
  },
  demandes: {
    title: 'Demandes de devis',
    intro: 'Toutes les demandes, du premier contact au voyage terminé.',
    news: { date: '2026-12-14', items: [
      'Les onglets sont rangés en trois groupes : « Étapes », « À faire » (en orange quand une action attend) et « Rangement » (Archivées et Test, à droite).',
      'Nouvel onglet « Test » : les demandes d’essai, conservées mais retirées des listes, du tableau de bord, de la comptabilité et des relances.',
      'Nouveau bouton « Classer en test la sélection » : cochez vos demandes d’essai, puis classez-les d’un coup.',
      'Une pastille avec les initiales du client devant chaque nom ; sa couleur suit le statut (bleu Nouveau, jaune Contacté, violet Devis envoyé, vert Confirmé, rouge Perdu).',
    ] },
    sections: [
      { heading: 'Trouver une demande', items: [
        'Les onglets sont rangés en trois groupes. « Étapes » : où en est chaque demande (Toutes, Nouveau, Contacté, Devis envoyé, Confirmé, Terminé, Perdu). « À faire » : les actions en attente (À relancer, Acompte en attente), en orange quand il y en a, en gris à zéro. « Rangement », à droite : Archivées et Test, pour retrouver un ancien dossier ou un essai. Sur téléphone, tout est dans la liste « Afficher ».',
        'Les statuts : Nouveau → Contacté → Devis envoyé → Confirmé → Terminé (ou Perdu). « Terminé » s’applique tout seul le lendemain du retour d’un voyage confirmé ; une lettre de remerciement part alors automatiquement au client.',
        'Recherche par référence, nom ou e-mail ; filtres Prestation et Origine ; tri par date de réception ou par départ le plus proche.',
        'Badge rouge « E-mail invalide » : l’adresse du client a été refusée ; ouvrez la fiche pour la corriger.',
        '« Vérifier les e-mails » : contrôle toutes les adresses des clients d’un coup, sans envoyer aucun message.',
        'Les badges : « +24 h » (nouvelle demande pas encore traitée), « À relancer » (devis envoyé depuis plus de 7 jours), « Acompte en attente » ou « Acompte reçu », « Terminé », « À archiver », « E-mail invalide ».',
      ] },
      { heading: 'Ce que vous pouvez faire', items: [
        '« Nouveau dossier » : créer une demande reçue par WhatsApp, téléphone ou e-mail.',
        '« Exporter en CSV » : la liste affichée, pour un tableur.',
        'Cocher plusieurs demandes puis « Archiver la sélection », ou « Archivage rapide » par règle (perdues, voyages terminés, sans suite). Une demande archivée reste consultable et peut être désarchivée.',
        'Onglet « Test » (Rangement, à droite) : les demandes d’essai, dont toutes celles enregistrées avant le 14/12/2026. Elles sont conservées mais n’apparaissent nulle part ailleurs (listes, statistiques, comptabilité, clients, relances). « Retirer des tests » en refait de vraies demandes.',
        'Nouvel essai : cochez-le dans la liste puis « Classer en test la sélection » (plusieurs d’un coup), ou ouvrez la demande puis « Classer en test » en haut de la fiche (sur téléphone : « Autres actions »). Faites-le dès la fin de l’essai : tant qu’elle n’est pas classée, la demande compte comme une vraie (notification, e-mail à l’équipe, tableau de bord, relances automatiques).',
      ] },
      { heading: 'Règles automatiques', items: [
        'Une demande non confirmée dont la date de départ est passée devient « Perdu » automatiquement le lendemain.',
        'Une demande sans date de départ ni montant reçoit un e-mail de relance après 7 jours sans nouvelles, puis devient « Perdu » après 30 jours (voir « À valider »).',
        '« Contacté » s’applique tout seul au premier échange noté avec le client.',
        'Chaque règle laisse une note dans le journal de la demande.',
      ] },
    ],
  },
  'clients-fiche': {
    title: 'Fiche client',
    intro: 'Toutes les demandes et tous les échanges d’un même client.',
    news: { date: '2026-12-18', items: [
      'En bas de la fiche : « E-mails envoyés au client », le contenu exact de chaque e-mail parti de la plateforme (devis, paiements, relances…), toutes demandes confondues. Copie conservée à partir du 18/12/2026.',
    ] },
    sections: [
      { heading: 'Ce que vous voyez', items: [
        'Les coordonnées du client, ses demandes (statut, montant), le journal de tous ses échanges et les e-mails que la plateforme lui a envoyés (cliquez pour lire).',
        'Ses réponses par e-mail arrivent dans la boîte de réception habituelle : résumez-les dans le journal d’une demande.',
        'Cliquez sur une demande pour ouvrir sa fiche.',
      ] },
    ],
  },
  clients: {
    title: 'Clients',
    intro: 'Les demandes regroupées par client : même e-mail, ou même téléphone pour les dossiers sans e-mail.',
    news: { date: '2026-12-14', items: [
      'Une pastille avec les initiales de chaque client devant son nom, pour repérer les clients d’un coup d’œil.',
    ] },
    sections: [
      { heading: 'Ce que vous pouvez faire', items: [
        'Rechercher un client par nom, e-mail ou téléphone.',
        'Voir combien de demandes il a faites, combien sont confirmées, le montant confirmé et la dernière activité.',
        'Ouvrir sa fiche pour retrouver toutes ses demandes et ses échanges.',
      ] },
    ],
  },
  planning: {
    title: 'Planning',
    intro: 'Les voyages confirmés et les devis envoyés qui ont une date de départ, mois par mois.',
    sections: [
      { heading: 'Ce que vous voyez', items: [
        'Les chiffres : voyages confirmés à venir, jours de route réservés, prochain départ.',
        'Chaque voyage : dates, client, circuit, voyageurs, véhicule, chauffeur. Une icône orange signale un chauffeur ou un véhicule à affecter.',
        'Les chevauchements : plusieurs voyages en même temps pour trop peu de chauffeurs.',
      ] },
      { heading: 'Qui est libre ?', items: [
        'Choisissez des dates : la liste montre les véhicules et les chauffeurs libres ou occupés (jours de retour à vide compris).',
        'Utile pour répondre à un client avant même qu’il confirme.',
      ] },
    ],
  },
  'planning-chauffeur': {
    title: 'Mes voyages',
    intro: 'Les voyages confirmés qui vous sont affectés.',
    sections: [
      { heading: 'Ce que vous voyez', items: [
        'Pour chaque voyage : dates, client, circuit, voyageurs, véhicule et téléphone du client.',
        'Votre indemnité et si elle est déjà versée.',
      ] },
    ],
  },
  'parc-admin': {
    title: 'Chauffeurs',
    intro: 'L’équipe des chauffeurs-guides (permanents et renforts), et la liste des véhicules de la flotte à consulter.',
    sections: [
      { heading: 'Chauffeurs', items: [
        '« Ajouter un chauffeur » : permanent ou renfort temporaire. Chaque chauffeur actif compte pour un véhicule disponible dans le planning.',
        'Un renfort peut conduire n’importe quel véhicule : dans la fiche d’une demande, changez simplement le chauffeur.',
        'Véhicule et chauffeur se changent à tout moment (Admin et Super admin) ; changer le titulaire d’un véhicule ne modifie pas les voyages déjà affectés.',
      ] },
      { heading: 'Véhicules de la flotte', items: [
        'Cette liste sert à consulter : chaque véhicule avec son immatriculation, son chauffeur titulaire et ses prochains voyages.',
        'Les véhicules sont enregistrés par le Super admin.',
        'Dans une demande, choisir un véhicule affecte automatiquement son chauffeur titulaire : plus besoin de choisir les deux à chaque fois.',
      ] },
    ],
  },
  comptabilite: {
    title: 'Comptabilité',
    intro: 'Les voyages confirmés de l’année : chiffre d’affaires, encaissements et indemnités des chauffeurs.',
    news: { date: '2026-12-28', items: [
      'Encaissé et reste à encaisser : désormais calculés comme sur la fiche de chaque demande, à partir des paiements enregistrés (et non plus du montant théorique de l’acompte dès que la case est cochée). « Solde reçu » coché = voyage entièrement réglé.',
    ] },
    sections: [
      { heading: 'Ce que vous voyez', items: [
        'Chiffre d’affaires confirmé, ventilé en location, indemnités, carburant et autres frais.',
        'Encaissé (paiements enregistrés, comme sur la fiche de chaque demande ; « dont acomptes » d’abord jusqu’au montant de l’acompte, puis « dont soldes ») et reste à encaisser.',
        'Les totaux par mois, les indemnités par chauffeur et la liste des voyages confirmés.',
      ] },
      { heading: 'Ce que vous pouvez faire', items: [
        'Changer d’année, exporter en CSV.',
        'Marquer un solde reçu ou une indemnité versée (ou l’annuler).',
        'Un voyage sans montant ou non ventilé est signalé : complétez la ventilation dans sa fiche (rubrique 03).',
      ] },
    ],
  },
  parc: {
    title: 'Parc et chauffeurs',
    intro: 'Tout le parc sur une seule page, en quatre onglets : Véhicules, Chauffeurs, Durées et distances, Retours à vide. Les prix servent au calcul automatique des devis.',
    news: { date: '2026-12-30', items: [
      'La page porte le même nom que dans le menu : « Parc et chauffeurs » (avant : gestion du parc). Une valeur refusée (prix, durée, distance…) affiche maintenant la raison, en français.',
      'Onglet « Durées et distances » : pour chaque circuit, la distance se saisit ici (km parcourus avec les voyageurs, sans retour à vide ni les 200 km de visites). Elle est enregistrée dans Sanity et sert au carburant des devis et du prix « À partir de ».',
      'À côté, les chiffres écrits dans les textes du circuit (FR, EN, IT) : cochez « Mettre aussi à jour les chiffres écrits » pour qu’ils prennent la même valeur.',
      'Les circuits « Bientôt » (en préparation) ont un fond violet et une étiquette « Bientôt » dans la liste des circuits, pour les repérer d’un coup d’œil.',
      'Retours à vide plus simples : 4 questions (où se termine le voyage, combien de jours, combien de km, quels circuits). Les réglages rares (bateau, mots-clés, codes) sont rangés dans « Options avancées ». Une liste montre les circuits sans retour à vide.',
      'Fiche PDF de chaque circuit : créée automatiquement à partir du site et de l’Admin, toujours à jour (FR, EN, IT). Réservée aux voyageurs qui ont écrit : le client saisit la référence de sa demande (AR-…, dans son e-mail de confirmation) ou se connecte à My Way avec Google ; liens FR/EN/IT sous le titre du circuit, onglet Durées et distances.',
      'Durées : le raccourci « Appliquer partout » remplit d’un coup les 6 cases quand la durée est la même toute l’année et sur toutes les routes.',
    ] },
    sections: [
      { heading: 'Onglet Véhicules', items: [
        'Une catégorie par ligne (par exemple « van », Hyundai County, 14 places) : places, prix par jour, devise et « Véhicules dans la flotte ».',
        'Sous chaque catégorie, dépliez « Véhicules de cette catégorie » : un bloc à plier ou déplier par véhicule. Si la flotte compte 2 véhicules, il y a 2 blocs.',
        'Pour chaque véhicule : immatriculation, chauffeur titulaire, surnom et notes, puis « Enregistrer ». Un bloc orange « à renseigner » indique un véhicule pas encore saisi.',
        'Pour ajouter un véhicule, augmentez « Véhicules dans la flotte » et enregistrez la catégorie : un nouveau bloc apparaît. Ce nombre ne descend pas sous le nombre de véhicules actifs.',
        'Désactivez un véhicule vendu ou en panne longue : il n’est plus proposé. « Supprimer » n’est possible que s’il n’a jamais servi.',
        'Ces véhicules apparaissent ensuite dans l’onglet Chauffeurs (« Titulaire de… »), le Planning et la fiche de chaque demande.',
        'Carburant : prix du litre, consommation moyenne et taux fixe « 1 € = … Ar ». Tant que le taux est vide, le carburant n’est pas ajouté aux devis en euros.',
      ] },
      { heading: 'Onglet Chauffeurs', items: [
        '« Ajouter un chauffeur » : permanent ou renfort temporaire. Chaque chauffeur actif compte pour un véhicule disponible dans le planning.',
        'Un renfort peut conduire n’importe quel véhicule : dans la fiche d’une demande, changez simplement le chauffeur.',
        'Véhicule et chauffeur se changent à tout moment (Admin et Super admin). L’Admin voit seulement cet onglet, sans les prix.',
      ] },
      { heading: 'Calcul du devis', items: [
        'Une journée = prix du véhicule + indemnité du chauffeur (30 €), comptée aussi les jours de retour à vide : c’est la part A.',
        'Carburant (part B) = (distance du circuit + retour à vide + 200 km de visites) × consommation × prix du litre.',
        'Total du devis = A + B.',
      ] },
      { heading: 'Autres onglets', items: [
        'Durées et distances : durée de chaque circuit selon la saison et l’état des routes, et distance du circuit (enregistrée dans Sanity, avec mise à jour possible des chiffres écrits dans les textes).',
        'Retours à vide : jours et distances du retour vers Antananarivo selon la fin du circuit.',
      ] },
      { heading: 'Ajouter un retour à vide (pas à pas)', items: [
        'Onglet Retours à vide, « + Ajouter une fin de voyage ».',
        '1. Où se termine le voyage ? (ex. Tuléar). 2. Combien de jours pour rentrer à Antananarivo ? 3. Combien de km par la route ? 4. Cochez les circuits qui se terminent là.',
        'Voyage sur mesure : cochez aussi la région concernée (une case couvre le français, l’anglais et l’italien).',
        '« Ajouter ». Le devis compte alors ces jours (véhicule + chauffeur) et le carburant du retour.',
        'Un circuit qui se termine à Antananarivo n’a besoin d’aucune règle.',
      ] },
    ],
  },
  temoignages: {
    title: 'Témoignages des clients',
    intro: 'Les témoignages écrits par les clients depuis My Way ou leur espace « Mes voyages ». Rien n’apparaît sur le site sans votre validation.',
    news: { date: '2026-12-29', items: [
      'Le client écrit maintenant son témoignage directement dans My Way, sous son voyage, dès que le voyage est confirmé (avant, pendant ou après). Il arrive ici « À valider ».',
      'Dans le menu, la page est un onglet de « Clients et témoignages » ; le compteur montre ce qui attend votre clic.',
    ] },
    sections: [
      { heading: 'D’où viennent les témoignages', items: [
        'Le client se connecte avec Google à My Way (même adresse que sa demande). Sous son voyage confirmé : « Partager mon témoignage ». Le même formulaire est aussi dans « Mes voyages ».',
        'Il choisit sa note, écrit son texte (30 caractères au moins), le nom affiché (prénom et initiale proposés) et son pays, puis coche l’accord de publication.',
        'Il peut modifier son texte tant qu’il n’est pas publié ; chaque nouvelle version revient « À valider ».',
      ] },
      { heading: 'Ce que vous pouvez faire', items: [
        '« Publier sur le site » : le témoignage apparaît sur la page du circuit concerné et dans les blocs « Témoignages » du site, après ceux choisis dans Sanity Studio.',
        '« Ne pas publier » : il reste ici, dans « Non publiés » ; le client voit qu’il n’a pas été publié et peut l’envoyer à nouveau modifié.',
        '« Retirer du site » (témoignage publié) et « Remettre à valider » si vous changez d’avis.',
        '« Corriger » : orthographe, nom affiché, pays ou note. Ce sont les mots du client : pour tout autre changement, demandez-lui son accord.',
        'Le lien « Demande … » ouvre la fiche du voyage concerné.',
      ] },
    ],
  },
  promotions: {
    title: 'Promotions',
    intro: 'Le réglage des offres du moment. Le contenu des offres (titre, texte, visuel, circuits, dates) se rédige dans Sanity Studio.',
    sections: [
      { heading: 'Ce que vous pouvez faire', items: [
        'Régler la réduction en pourcentage, de 1 à 12 % seulement, et activer l’offre sur le site. Une ancienne valeur plus élevée est ramenée à 12 %.',
        'Facultatif : un tarif spécial par jour pour chaque véhicule, et l’affichage « Tarif spécial dès X € ».',
        'Le pourcentage s’applique à la part A (location et indemnité du chauffeur), jamais au carburant. Un tarif spécial par jour ne remplace que le prix de la location.',
        'Une offre n’apparaît que si elle est publiée dans Sanity, active ici et dans ses dates.',
      ] },
    ],
  },
  paiement: {
    title: 'Paiement et acompte',
    intro: 'Les informations de paiement montrées aux clients (devis, page de suivi, e-mails).',
    sections: [
      { heading: 'Ce que vous pouvez faire', items: [
        'Régler le pourcentage d’acompte, le moyen de paiement (Mobile Money), le numéro, le titulaire et les instructions.',
        'Vérifier le rendu dans « Aperçu côté client ».',
        'Un changement s’applique aux prochains devis ; les devis déjà envoyés gardent leurs montants.',
      ] },
    ],
  },
  utilisateurs: {
    title: 'Utilisateurs',
    intro: 'Les comptes qui ont accès à l’Admin.',
    news: { date: '2026-12-30', items: [
      'Si l’e-mail d’invitation ne part pas, l’écran le dit et affiche le mot de passe temporaire à transmettre vous-même.',
      'Rôle Admin précisé : il voit aussi les Témoignages et peut les publier, les retirer ou les corriger.',
    ] },
    sections: [
      { heading: 'Les rôles', items: [
        'Super admin : tout, y compris les prix, la comptabilité et les utilisateurs.',
        'Admin : À valider, demandes, clients, planning, témoignages et chauffeurs (avec la liste des véhicules), sans les prix, la comptabilité ni les réglages.',
        'Chauffeur : uniquement ses voyages et son compte.',
      ] },
      { heading: 'Ce que vous pouvez faire', items: [
        'Inviter un utilisateur, changer son rôle, désactiver ou réactiver un compte (un compte désactivé est déconnecté aussitôt).',
      ] },
    ],
  },
  'mon-compte': {
    title: 'Mon compte',
    intro: 'Vos informations de connexion et votre mot de passe.',
    news: { date: '2026-12-30', items: [
      'Un mot de passe actuel incorrect est maintenant signalé clairement.',
    ] },
    sections: [
      { heading: 'Ce que vous pouvez faire', items: [
        'Changer votre mot de passe. Pour le Super admin : aussi la protection du clic droit sur le site.',
        'Les notifications ne se règlent pas ici : ouvrez la cloche, puis « Activer les notifications sur cet appareil ».',
        'Installer l’Admin sur cet appareil : en bas du menu, « Langue, thème, liens », puis « Installer sur l’appareil ».',
      ] },
    ],
  },
  applications: {
    title: 'Applications Android',
    intro: 'Les applications « ANABO Roadtrip » (voyageurs) et « ANABO Admin » à installer sur un téléphone Android.',
    sections: [
      { heading: 'Comment faire', items: [
        'Ouvrez cette page sur le téléphone (connecté à l’Admin) et touchez « Télécharger l’APK », puis autorisez l’installation.',
        'Les applications affichent le site en ligne : elles se mettent à jour toutes seules à chaque déploiement.',
        'Sur iPhone ou sans APK : en bas du menu, « Langue, thème, liens », puis « Installer sur l’appareil ».',
      ] },
    ],
  },
}

/** Clé du guide de la page ouverte (null si la page n'en a pas). */
export function guideKeyForPath(pathname: string, role?: string): string | null {
  const p = pathname.replace(/\/+$/, '')
  if (p === '/admin/planning' && role === 'CHAUFFEUR') return 'planning-chauffeur'
  if (p === '/admin/demandes/nouvelle') return 'demandes-nouvelle'
  if (p === '/admin/demandes/verifier-emails') return 'verifier-emails'
  if (/^\/admin\/demandes\/[^/]+$/.test(p)) return 'demandes-fiche'
  if (/^\/admin\/clients\/[^/]+$/.test(p)) return 'clients-fiche'
  if (p === '/admin/parc' && role !== 'SUPER_ADMIN') return 'parc-admin'
  const key = p.split('/')[2]
  return key && GUIDES[key] ? key : null
}

/** Guide de la page ouverte (null si la page n'en a pas). */
export function guideForPath(pathname: string, role?: string): AdminGuide | null {
  const key = guideKeyForPath(pathname, role)
  return key ? GUIDES[key] : null
}

/** Nouveautés encore signalées (moins de NEWS_DAYS jours). */
export function freshNews(guide: AdminGuide | null, now = Date.now()) {
  if (!guide?.news) return null
  const age = now - new Date(`${guide.news.date}T00:00:00+03:00`).getTime()
  return age >= 0 && age < NEWS_DAYS * 86_400_000 ? guide.news : null
}

/**
 * Guides rattachés à une entrée du menu : la page elle-même et ses sous-pages
 * (ex. « Demandes de devis » : liste, fiche, nouvelle demande, vérification des e-mails).
 */
export function guideKeysForMenu(href: string, role?: string): string[] {
  const own = guideKeyForPath(href, role)
  const base = href.split('/')[2]
  const children = base === 'demandes' ? ['demandes-fiche', 'demandes-nouvelle', 'verifier-emails'] : base === 'clients' ? ['clients-fiche'] : []
  return [...(own ? [own] : []), ...children]
}

export function guideByKey(key: string): AdminGuide | null {
  return GUIDES[key] || null
}

/** Version des nouveautés mémorisée à la lecture : date + nombre de lignes (une ligne ajoutée le même jour est signalée). */
export const newsVersion = (news: { date: string; items: string[] }) => `${news.date}#${news.items.length}`

/** Clé mémorisée sur l'appareil quand l'utilisateur a ouvert le guide après une nouveauté. */
export const guideSeenStorageKey = (key: string) => `admin-guide-vu:${key}`
/** Événement envoyé quand un guide vient d'être lu (le menu retire alors son point). */
export const GUIDE_SEEN_EVENT = 'admin-guide-vu'
