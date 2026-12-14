# ANABO Roadtrip Madagascar

Site web multilingue (FR / EN / IT) de **roadtrip.anabo.mg** : location de voiture avec chauffeur-guide, circuits et voyages sur mesure à Madagascar. Le site est porté par Vonjy, chauffeur-guide certifié depuis 2017, qui travaille avec une équipe de chauffeurs-guides issus des écoles de tourisme et des tours opérateurs malgaches. Les visiteurs consultent les circuits et demandent un devis avec une estimation immédiate ; l’équipe traite les demandes dans un espace d’administration.

## Identité officielle

- **Nom commercial** : ANABO Roadtrip Madagascar
- **Raison sociale** : Société Individuelle
- **Activité** : location de véhicules avec chauffeur-guide et organisation de circuits touristiques à Madagascar.
- **Descriptif commercial** : Madagascar Car Rental with Driver-Guide - Malagasy Company
- **Domaine principal** : `anabo.mg`
- **Sous-domaine du site** : `roadtrip.anabo.mg` (adresse canonique)
- **Alias** : `madagascar-roadtrip.anabo.mg`
- **Adresse** : Antananarivo 102, Madagascar
- **Téléphone / WhatsApp** : +261 34 14 914 54
- **E-mail** : <mytrip.mada@gmail.com>
- **NIF / STAT** : 2000644400 / 11 2011 0 06 705
- **Hébergeur** : Simafri (Madagascar)

## Fonctionnalités

### Site public (`/fr`, `/en`, `/it`)

- **Accueil, Madagascar, Idées de circuits, Conseils de voyage, À propos, Contact**, gérés dans Sanity. La page Idées de circuits affiche une carte « voyage » par circuit publié ; les anciennes idées FR/EN/IT de `web/src/lib/anabo-curated-content.ts` ne s’ajoutent que si aucun circuit Sanity ne les remplace (même slug, slug correspondant dans `CURATED_TO_SANITY_SLUG` ou même titre).
- La signature **« Your trip, your way! »** est cohérente dans l’en-tête et le pied de page. L’accueil présente aussi Vonjy avec sa photo devant son Prado (`web/public/sary/vonjy-accueil.jpeg`), met en avant le savoir local du chauffeur-guide et l’offre tout-en-un à prix compétitif, et propose une mini-FAQ de trois questions en FR / EN / IT.
- **En-tête** : logo centré au-dessus du slogan « Your trip, your way! ».
- **Hero de la page Contact** : boutons WhatsApp, « Appelez-moi » (téléphone de Vonjy) et « Écrivez-moi » à la place du bouton d’action (`ContactMeButtons withCall`).
- **Hero des pages À propos et Conseils de voyage** (`about-us`, `trip-guidelines`) : « Appelez-moi » et « Écrivez-moi » (côte à côte sur mobile), puis « Demander un devis » vers `/contact` (`HeroSection quoteButtons`, `ContactMeButtons channels`).
- **Images** : toutes servies par l’optimiseur de Next.js ou le CDN Sanity en AVIF / WebP selon le navigateur (vérifié en production) ; les vignettes du formulaire Sur mesure passent aussi par le format automatique du CDN.
- **Page Sur mesure** : cartes animées (léger zoom en boucle sur les régions, expériences et véhicules ; diaporama des photos de la galerie pour les circuits à combiner), consigne « Cliquez sur une ou plusieurs cartes pour les sélectionner » et pastille « Cliquer pour choisir / Sélectionné » sur chaque carte ; encadré « Bon à savoir » sur l’enchaînement des circuits (fin dans une ville ou un aéroport régional, retour à vide compté dans le devis, relais possible par un autre véhicule) ; le même encadré figure dans la demande de devis, sous « Souhaitez-vous ajouter une extension ? » (mis en avant dès qu’une extension est cochée) ; FR / EN / IT.
- **Installer sur l’appareil** (`InstallPrompt`, site public et Admin) : carte en bas à gauche « Installer ANABO Roadtrip / ANABO Admin » qui reste affichée jusqu’au choix du visiteur (Installer ou Plus tard). Sur le site public, elle attend la réponse au bandeau des cookies et ne s’affiche que si « Proposer l’installation » est coché. « Plus tard » ou un refus dans la fenêtre du navigateur la mettent en pause 14 jours (`localStorage` : `anabo-install-site`, `anabo-install-admin`). Masquée si le site est déjà installé (application, écran d’accueil). Sur iPhone : explication « Partager → Sur l’écran d’accueil ». Dans l’Admin, la carte n’apparaît qu’une fois connecté, et le menu (ainsi que la page de connexion `/admin/login`) garde en permanence un bouton **Installer sur l’appareil** (`AdminInstallButton`, masqué si l’Admin est déjà ouvert en application) : fenêtre d’installation du navigateur, sinon marche à suivre. La proposition du navigateur est captée dès la page de connexion (`src/lib/install-prompt.ts`).
- **Hors ligne** (`OfflineNotice`, site public et Admin) : bandeau en haut « Vous êtes hors ligne… » (FR/EN/IT) dès que la connexion tombe, puis « Connexion rétablie ». Si une page est ouverte sans connexion, les service workers (`public/sw.js` pour le site, `public/admin-sw.js` pour l’Admin) affichent `public/offline.html` (aucune page n’est mise en cache, le site est toujours chargé depuis internet). Fichiers à inclure dans l’archive : `public/sw.js`, `public/offline.html`, `public/admin-sw.js`. Sur le site public, `/sw.js` n’est installé que si la case « Page hors ligne » des préférences de cookies est cochée (prop `requireConsent`) ; l’Admin l’installe toujours.
- **Applications Android** (TWA, Super Admin → section « Compte » → « Applications Android », visible en mode Simple et Avancé) : « ANABO Roadtrip » (`mg.anabo.roadtrip`, ouvre `/fr`) et « ANABO Admin » (`mg.anabo.roadtrip.admin`, ouvre `/admin/dashboard`). Elles affichent le site en ligne, donc se mettent à jour à chaque déploiement. Fichiers : `public/manifest.webmanifest`, `public/admin.webmanifest`, `public/app-icons/`, `public/.well-known/assetlinks.json` (empreinte SHA-256 de la clé de signature, sans elle la barre d’adresse s’affiche). Les APK sont dans `web/private-apps/` (hors Git, inclus dans l’archive), téléchargés par `/admin/applications/telecharger/[app]` (Super Admin seulement). Refabriquer : `cd D:\Vonjy\android-tools\twa-builder && node build-apps.js` (augmenter `VERSION` dans le script). La clé `D:\Vonjy\android-tools\cles\anabo-android.keystore` et son mot de passe ne doivent jamais être perdus ni mis dans Git.
- **Langue selon le pays** (`src/middleware.ts`, `src/app/api/geo-locale/route.ts`, `src/lib/geo-locale.ts`) : à la première visite d’une adresse sans langue (ex. `/` ou `/about-us`) et sans cookie `NEXT_LOCALE`, le pays de l’adresse IP (en-tête `X-Forwarded-For`) choisit la langue : français pour les pays francophones (France, outre-mer, Madagascar, Afrique francophone…), italien pour l’Italie, Saint-Marin et le Vatican ; en Suisse, Belgique, Luxembourg, Canada, Maurice et aux Seychelles, la langue du navigateur départage ; ailleurs, la langue du navigateur, sinon l’anglais. Le choix est gardé dans `NEXT_LOCALE` (les drapeaux l’emportent ensuite). Base locale DB-IP « IP to Country Lite » (CC BY 4.0, mention dans la politique de confidentialité) : `web/geoip/dbip-country-lite.mmdb` (hors Git, livrée dans l’archive ; mise à jour facultative chaque mois : `https://download.db-ip.com/free/dbip-country-lite-AAAA-MM.mmdb.gz`). Sans le fichier, la langue du navigateur s’applique. Contrôle : `https://roadtrip.anabo.mg/api/geo-locale?verifier=1` affiche le pays et la langue détectés pour sa propre adresse.
- **Saisons** (`src/lib/season.ts`, règle unique `isDryMonth`) : saison sèche d’avril à octobre (haute saison, `DRY`), saison des pluies de novembre à mars (`RAINY`). Elle sert au calcul des durées des circuits, à la demande de devis et à l’Admin. Couleurs : orange `rgb(186 74 12)` (sèche ; teinte approfondie pour un contraste AA sur fond crème) et bleu océan `rgb(22 110 180)` (pluies, la saison la plus chaude ; en thème « pluies », les cartes `bg-white` du site public deviennent bleu glacier et leurs bordures bleu ciel, variables `--card-bg-rgb` / `--card-border-rgb`), en petits rectangles arrondis (`SeasonMark`) dans la demande de devis, la fiche d’une demande et « Gestion du parc ». Sous les drapeaux du Header (`SeasonSwitcher`), deux rectangles fins et allongés changent la couleur d’accent du site public. **Par défaut, la couleur suit la saison en cours à Madagascar** (heure d’Antananarivo, `currentSeason`) ; un choix du visiteur est gardé dans `localStorage` (`saison:période`, ex. `seche:pluies-2026`) jusqu’au changement de saison, puis l’automatique reprend (`seasonInitScript`, appliqué avant l’affichage). L’accent est une variable CSS (`--accent-rgb`, `globals.css`) : ne plus écrire `#D2540F` en dur dans les composants publics, utiliser `accent`. L’Admin, les e-mails et les PDF gardent l’orange.
- **Carrousel 3D de l’accueil** (`Slider3D`) : titres et sous-titres réglés en couleur « or » dans Sanity affichés en serif italique (police d’accent), orange clair pour rester lisibles sur la photo ; léger zoom animé en boucle sur chaque photo (désactivé si le visiteur réduit les animations).
- **Textes longs repliés** (`ReadMore`) : dans toutes les sections de texte, au-delà d’une dizaine de lignes, le texte se replie avec un fondu et « … Lire la suite » l’affiche en entier (« Réduire » pour le replier) ; tout est imprimé.
- **Conseils de voyage** : chaque section se termine par un bouton « Découvrir les idées de circuits » (vers `/tour-ideas`) quand elle n’a pas déjà de bouton.
- **Boutons de contact** : à côté des boutons d’action (blocs d’appel à l’action, présentation de Vonjy, page Contact, menu mobile, barre de devis des circuits), « Contactez-moi / Contact me / Contattami » (WhatsApp de Vonjy) et « Écrivez-moi / Mail me / Scrivimi » (e-mail), groupe intitulé « Get in touch with me » ; un bouton n’est pas ajouté si un bouton voisin mène déjà au même endroit (`web/src/components/ui/ContactMeButtons.tsx`). Ils passent **toujours avant** le bouton principal (« Créer mon voyage sur mesure », « Demander un devis », « Découvrir mon parcours »…) ; sur mobile, les deux boutons sont côte à côte à parts égales (grille 2 colonnes) au-dessus du bouton principal en pleine largeur.
- **Tarifs de location** (accueil, `#tarifs-voitures`) : pour chaque véhicule, grande carte photo avec bouton flèche vers le devis et petite carte superposée affichant le prix par jour ; mise en page automatique pour toute section de cartes dont les titres suivent le format « Nom · 60 € / jour » (`web/src/components/pages/VehicleRateCards.tsx`). Le prix affiché est celui du titre de la carte dans Sanity.
- **Hero** : un seul bouton, le bouton principal défini dans Sanity (sur les circuits, il ouvre le devis avec le circuit présélectionné ; à défaut de bouton, « Contactez-moi »). Le sous-titre de l’accueil commence par la signature « Your trip, your way! » (première ligne, mise en avant).
- **En-tête** : sélecteur de langue réduit aux drapeaux (la langue active est entourée d’un anneau terre rouge) et bouton **My Way** (panier) toujours visible.
- **Madagascar** : présentation de l’île (situation, relief, climat, histoire) et galerie « Madagascar en images » en **collage de tirages photo** (cadre blanc, inclinaison et décalage stables par photo, ruban adhésif sur environ un tirage sur trois, redressement au survol), ouvrable en diaporama plein écran (clic ou toucher, flèches, glissement, lecture automatique). Réglages par photo dans Studio : taille, superposition, **inclinaison** (automatique, droite, penchée, très penchée), voile, pixelisation, légende (`web/src/components/pages/PuzzleGallery.tsx`).
- **10 circuits** : repères (durée, étapes, départ et arrivée), menu déroulant « Changer de circuit » listant tous les circuits et puces « Sur cette page » sous l’en-tête, parcours animé, programme jour par jour en frise, recommandations « À découvrir » en boucle continue (pause au survol ou au toucher, désactivée si le visiteur réduit les animations) suivies d’une rangée de vidéos contrôlables, galerie « Photos du circuit » en mosaïque (photos jamais recadrées), barre « Demander un devis » (`/contact?circuit=…` présélectionne le circuit) ; **voyage sur mesure**.
- Dans Sanity, le bloc **Vidéo** s’ajoute aux modules de page. Les vidéos de la rangée globale « À découvrir » se gèrent dans **Paramètres du site → Vidéos « À découvrir »** ; elles sont affichées sur tous les circuits, peuvent être activées/désactivées et comporter des titres et descriptions FR/EN/IT.
- **FAQ** (`/faq`) : 30 questions en 6 thèmes, avec données structurées `FAQPage`.
- **Demande de devis** : guide repliable en haut du formulaire (`QuoteFormGuide.tsx`, FR/EN/IT, voix de Vonjy : étapes du formulaire, champs obligatoires, aucun paiement à ce stade) ; montant exact affiché dès le choix du circuit (durée du programme), fourchette selon la saison et l’état des routes, cumul des circuits (extensions et « circuits à combiner » du sur mesure), retours à vide et option Nosy Be, proposition d’un circuit complémentaire quand les dates dépassent le programme ; carburant compris dans le montant : total = A + B, où A = jours du devis × (location du véhicule + indemnité chauffeur 30 €) et B = carburant (somme des distances des circuits choisis + retour à vide + 200 km par circuit, 16 L/100 km, 4 200 Ar/L, converti au taux fixe « 1 € = … Ar » réglé par le super-admin ; tant que ce taux est vide, le carburant reste affiché en ariary et n’est pas ajouté). Les promotions ne remisent jamais le carburant. Les droits d’accès aux visites et entrées de parcs sont à la charge du client, récapitulatif avant envoi, e-mails Resend au client et à l’équipe, suivi client sur `/devis/[référence]`. Si un itinéraire combiné ou une distance manque, le carburant est signalé comme à calculer dans le devis. Dans la fiche, la ventilation du montant comprend une part **Carburant** (location, indemnité, carburant, autres frais), reprise dans la Comptabilité, l’export CSV et le PDF du devis.
- **Espace client My Way** : connexion Google avec adresse vérifiée, panier de circuits persistant entre appareils, préparation d’une demande groupée, et suivi des demandes existantes (statut, circuit, dates, proposition et paiements). Les dossiers sont retrouvés par adresse e-mail Google vérifiée; les notes internes ne sont jamais affichées. Sans compte Google : « Ajouter à My Way » garde les circuits dans le navigateur (`web/src/lib/guest-cart.ts`), la page My Way les affiche avec « Demander un devis pour ces circuits », et ils sont transférés sur le compte à la première connexion Google ; My Way, Connexion et Mon compte proposent aussi « Pas de compte Google ? Demandez votre devis directement » (suivi par le lien reçu par e-mail). Le formulaire « Suivre ma demande » (My Way et Mon compte) donne accès à une demande avec sa référence (`AR-…`) et l’adresse e-mail utilisée : si les deux correspondent, redirection vers la page de suivi signée ; message neutre sinon, 10 essais par 15 minutes et par adresse IP (`web/src/lib/quote-lookup-actions.ts`). Les témoignages envoyés par le client, le chat et le partage de fichiers ne font pas partie de cette version.
- **Pages juridiques** (liens centrés sous la ligne du pied de page, au-dessus du copyright) : Annulation et remboursement (`/annulation`), Politique de confidentialité (`/privacy-policy`), Conditions générales d’utilisation (`/terms`), Avertissement (`/disclaimer`), Conditions de paiement (`/payment-terms`, identité de l’entreprise et paramètres de paiement lus dans les sources officielles), Préférences de cookies (`/cookie-preferences`), politique de cookies (`/politique-cookies`) ; bandeau de consentement.
- **Avis Tripadvisor « Ils nous font confiance »** (`JotformWidget`, widget Jotform) : la section reste visible même avant le choix des cookies (bouton « Afficher les avis ») ; si le widget est bloqué ou reste vide après 8 s (bloqueur de contenu d’Orion, Brave, Safari…), un message invite à autoriser le site, avec un lien vers Tripadvisor si `NEXT_PUBLIC_TRIPADVISOR_URL` est renseignée.
- **Préférences de cookies à cases à cocher** (`src/lib/consent.ts`, `ConsentChoices`, `CookieBanner`, `CookiePreferences`) : bandeau « Tout refuser / Personnaliser / Tout accepter » ; « Personnaliser » déplie les cases sur place. Indispensables toujours actifs, puis quatre cases : avis Tripadvisor (Jotform), cartes d’itinéraire (Google Maps, `ConsentMap`), proposer l’installation (`InstallPrompt`), page hors ligne (service worker `/sw.js`, désinstallé avec son cache si la case est décochée). Encart « Localisation et notifications » : le site public ne les demande jamais. Choix stocké en JSON dans `localStorage` (`cookie-consent`, `v: 2`) ; les anciennes valeurs `accepted` / `declined` restent lues. Changement diffusé par l’évènement `cookie-consent-change` (hook `useConsent`), sans rechargement. Sans accord, la carte et les avis sont remplacés par un bouton « Afficher… » qui coche la case correspondante. Les boutons flottants (WhatsApp) sont masqués tant que le bandeau est ouvert.
- Responsive de 320 px à l’écran large ; heures affichées en heure de Madagascar (GMT+3).

### Administration (`/admin`)

| Page | Rôle |
| --- | --- |
| Tableau de bord | Chiffres clés, alertes de capacité, dernières demandes, interrupteur « Protection du clic droit » (super-admin) |
| Demandes de devis | Liste paginée (10 par page), filtres (listes déroulantes sur mobile), archivage manuel ou par règle, règle des dates dépassées (`src/lib/quote-expiry.ts` : Nouveau, Contacté ou Devis envoyé dont la date de départ est passée → « Perdu » automatiquement le lendemain, heure de Madagascar, sans message au client, note « Règle automatique » dans l’historique ; appliquée à l’ouverture de l’Admin et par le cron de rappel ; pour relancer : changer d’abord les dates, puis le statut), fiche détaillée avec « Résumé du voyage » (séjour, montant ventilé, écart avec l’estimation, acompte, solde, reste) ; règle **sans nouvelles** (même fichier) : Nouveau ou Contacté sans date de départ ni montant → après 7 jours sans signe de vie (création, modification de la fiche, échange au journal), **e-mail de relance automatique envoyé une seule fois** (`src/lib/follow-up-message.ts` : ce qui manque — date de départ, durée, circuit, confirmation du nombre de voyageurs —, FR/EN/IT, voix de Vonjy, lien de suivi, réponse à <contact@anabo.mg> ; noté au journal) et liste « À relancer » de À valider (WhatsApp avec le même message pré-rempli, bouton « J’ai relancé », `src/lib/follow-up-actions.ts`), puis Perdu automatique avec note après 30 jours ; la règle tourne à l’ouverture de l’Admin et via `/api/cron/admin-reminders` ; **statut « Terminé »** (calculé, `src/lib/trip-status.ts`) le lendemain du retour d’un voyage confirmé : badge dans les listes, onglet juste après « Confirmé », part dans le graphique du tableau de bord, et **lettre de remerciement automatique** (`buildThankYouMessage`, FR/EN/IT, voix de Vonjy, une seule fois, voyages terminés depuis moins de 14 jours, notée au journal) ; **adresses e-mail des clients** : au formulaire, suggestion des fautes de frappe (« Vouliez-vous dire …@gmail.com ? », `src/lib/email-suggest.ts`) et refus des domaines qui ne peuvent pas recevoir d’e-mails (DNS MX puis A/AAAA, `src/lib/email-check.ts` ; en cas de panne DNS, l’adresse est acceptée) ; après l’envoi, webhook Resend `/api/webhooks/resend` (signature Svix vérifiée avec `RESEND_WEBHOOK_SECRET`, événements `email.bounced` et `email.complained`) : note « E-mail refusé » au journal, badge rouge « E-mail invalide » (liste, fiche), alerte dans la cloche, rubrique « E-mails refusés » dans À valider, arrêt des e-mails automatiques (relance, remerciement), message WhatsApp pré-rempli pour demander la bonne adresse et correction de l’adresse dans la fiche (`src/lib/email-check-actions.ts`, note « Adresse e-mail corrigée ») ; **vérification sans envoi** (`checkEmailAddress`) : bouton « Vérifier l’e-mail » sur la fiche et page `/admin/demandes/verifier-emails` (bouton « Vérifier les e-mails » de la liste) qui contrôle d’un coup le format, les fautes de frappe, le domaine (MX, « null MX », A/AAAA ; une question DNS par domaine) et les refus déjà signalés, sans écrire en base ni envoyer de message |
| Nouveau dossier | Saisie d’un client arrivé par WhatsApp, téléphone, e-mail, rencontre ou recommandation (sans e-mail automatique) ; journal des échanges et négociation (prix proposé, remise, motif) sur chaque demande |
| Clients | Demandes regroupées par client (e-mail, sinon téléphone), fiche client avec ses demandes et le journal de ses échanges |
| Planning | Voyages confirmés et chevauchements véhicules/chauffeurs (« Mes voyages » pour un chauffeur) ; outil **Qui est libre ?** (dates du / au → chauffeurs libres ou occupés, retour à vide compris, `driverAvailability` dans `src/lib/fleet-capacity.ts`). Dans la fiche (rubrique 06), la liste des chauffeurs indique « ✓ Libre » / « ✗ Occupé » aux dates du voyage, libres en premier, avec des boutons « Affecter … » en un clic |
| Gestion du parc (`/admin/parc`) | Une seule page à quatre onglets (les anciennes adresses `/admin/prix` et `/admin/chauffeurs` y redirigent). **Véhicules** (super-admin) : une catégorie par ligne avec « Véhicules dans la flotte », jamais sous le nombre de véhicules actifs ; sous chaque catégorie, un bloc repliable par véhicule : immatriculation, chauffeur titulaire, surnom, notes, avec des emplacements « à renseigner » jusqu’au nombre prévu ; paramètres carburant et taux fixe 1 € = … Ar ; **Durées des circuits**, **Retours à vide** (jours et distances routières, super-admin) — **Chauffeurs** (Admin et Super admin ; l’Admin ne voit que cet onglet, avec la flotte en consultation, entrée « Chauffeurs » de son menu) : Équipe et renforts temporaires ; **véhicules de la flotte** (`FleetVehicle` : modèle, immatriculation unique, chauffeur titulaire, surnom, notes ; migration 0024). Les véhicules se **consultent** ici (titulaire, prochains voyages) ; ils se **saisissent** dans l’onglet Véhicules, sous leur catégorie (super-admin). Dans la fiche (rubrique 06), un clic sur un véhicule libre affecte le véhicule **et** son chauffeur titulaire ; un chauffeur choisi seul prend son véhicule titulaire si la demande n’en a pas ; le chauffeur se remplace à tout moment (renfort) sans changer le véhicule. Admin et Super admin |
| Comptabilité | Chiffre d’affaires ventilé (location, indemnités, autres frais), encaissé dont acomptes et soldes, reste à encaisser, indemnités par chauffeur (versées / à verser), export CSV (super-admin) |
| Paiement et acompte | Taux d’acompte et instructions de paiement (super-admin) |
| Utilisateurs | Invitation, modification, activation et suppression des comptes, fiche chauffeur liée (super-admin) |
| Mon compte | Profil, mot de passe, notifications push |

### Rôles

| Rôle | Accès |
| --- | --- |
| Super-administrateur | Tout, y compris Comptabilité, Gestion du parc (prix), Paiement et acompte, Utilisateurs |
| Administrateur | Tableau de bord, Demandes, Planning, Chauffeurs, Mon compte |
| Chauffeur | « Mes voyages » (ses voyages confirmés et son indemnité, relié à une fiche chauffeur) et Mon compte |

Le contrôle d’accès est centralisé dans `web/src/lib/admin-access.ts` : le compte est relu en base à chaque requête (un changement de rôle ou une désactivation s’applique immédiatement), la mise en page de l’Admin refuse les pages non autorisées et chaque action serveur vérifie le rôle. Un utilisateur ne peut ni supprimer ni rétrograder son propre compte ; le dernier super-administrateur actif ne peut pas être retiré.

## Évolution vers une plateforme touristique et commerciale

Objectif : faire d’ANABO une véritable entreprise touristique et de location de véhicules, avec un site qui attire les clients, Sanity qui pilote les contenus marketing et un Admin qui centralise ventes et opérations.

| Brique | Rôle visé |
| --- | --- |
| Site public | Marketing, circuits, promotions, circuit de l’année, acquisition |
| Sanity Studio | Contenus, promotions, galeries, circuit de l’année, avis |
| My Way | Panier, comptes clients, suivi des demandes |
| Admin central | Clients, devis, négociations, réservations, finances, véhicules, chauffeurs, planning |
| Base de données | Dossiers, clients, opérations, historiques |

**Phases** (chacune soumise à accord préalable, testée, sans suppression ni migration destructive) :

1. Audit en lecture seule — **fait le 04/12/2026** (chapitre 9 du document de livraison complet).
2. Marketing — **réalisée le 04/12/2026** (voir ci-dessous) : promotions (offres, réductions, forfaits, saisonnières), circuit de l’année, diaporama des cartes à partir de la galerie du circuit (défilement automatique, commandes affichables ou non depuis Studio), avis clients, données structurées TouristTrip / Offer, harmonisation FR / EN / IT.
3. Architecture commerciale — **réalisée le 04/12/2026** : types de prestation et origine du contact (voir ci-dessous).
4. Demandes externes (WhatsApp, téléphone, e-mail, direct, recommandation) et négociations : création de dossier dans l’Admin, fiche client unique, journal des échanges, remises et prix négociés.
5. Devis, réservations, paiements multiples et documents.
6. Parc automobile véhicule par véhicule, disponibilités, affectations, calendrier.
7. Tests complets et déploiement progressif.

**Phase 2 réalisée (marketing)** :

- **Promotions** : document Sanity « Promotion » (type d’offre, visuel, circuits, dates, textes FR/EN/IT, conditions) ; réduction **1 à 12 %** et activation dans **Admin > Promotions** (super-admin, table `PromotionRate`, migration 0017). Une offre s’affiche si elle est publiée, active et dans ses dates (`web/src/lib/marketing.ts`). Affichage : page `/[locale]/promotions` (sitemap, données structurées Offer), accueil, pastille sur les cartes, bandeau sur les circuits, module Studio « Promotions » ; le devis s’ouvre avec l’offre rappelée dans le message (`?promo=`). Réductions appliquées par Vonjy dans le devis (calcul automatique prévu en phase 3).
- **Tarif spécial** (`web/src/lib/promo-pricing.ts`) : calculé automatiquement dans l’estimation du devis (formulaire et recalcul serveur enregistré dans `estimateDetails.promotion`, affiché dans la fiche Admin) quand tous les circuits choisis sont couverts par une promotion active. Base : **tarif promotionnel par jour du véhicule** saisi dans Admin > Promotions (remplace le prix journalier du voyage et du retour à vide ; indemnité chauffeur inchangée), sinon le pourcentage interne. **Départs éligibles** (Sanity : « Départs éligibles à partir du / jusqu’au ») : hors période, le formulaire le signale sans afficher le montant. Par défaut aucun pourcentage n’est annoncé (« Tarif spécial ») ; l’affichage « Tarif spécial dès X € » (durée de programme la plus courte, véhicule le moins cher, 1 véhicule) s’active par promotion dans l’Admin. Colonnes `specialRates` et `showSpecialPrice` : migration 0018 (le site fonctionne avant le script, avec le pourcentage).
- **Promotions publiées** (04/12/2026) : « Saison verte : partez au Sud » (Sud et RN7, départs 15/01–31/03/2027), « Lacs et cascades : escapade à Ampefy » (départs 01/04–30/06/2027), « La saison des oiseaux » (Birding, départs 01/09–15/12/2027), en FR / EN / IT.
- **Circuit de l’année** : Studio > Paramètres du site > Marketing ; 2027 = Circuit du Grand Sud. Section d’accueil (diaporama de la galerie, durée de l’Admin, itinéraire, points forts, devis) et badge sur cartes et page (`components/marketing/CircuitOfYearSection.tsx`).
- **Diaporama des cartes** (`components/ui/CardSlideshow.tsx`) : photos de la galerie « Photos du circuit », boucle automatique, flèches et points réglables dans Studio, glissement tactile, pause au survol, désactivé si l’utilisateur réduit les animations.
- **Avis** : Témoignage avec « Circuit(s) concerné(s) » et « Afficher sur le site » ; section « Ils ont fait ce circuit » sur les pages concernées. Aucun avis fictif.
- **SEO** : données structurées TouristTrip sur chaque circuit.

**Phase 3 réalisée (architecture commerciale)** (`web/src/lib/commercial.ts`) :

- **Types de prestation** : Circuit, Voyage sur mesure, Location de voiture avec chauffeur, Transfert, Autre. Le formulaire de devis propose Circuit / Location avec chauffeur (estimation sur les dates, sans circuit) / Transfert (lieux de prise en charge et de dépose, tarif communiqué sur devis) ; la page Sur mesure marque ses demandes « Voyage sur mesure ».
- **Origine du contact** : Site internet, WhatsApp, Téléphone, E-mail, Contact direct, Recommandation, Autre (+ précision). Les demandes du site sont enregistrées « Site internet ».
- **Admin** : encadré « Prestation et origine » modifiable sur chaque demande (équipe), pastilles et filtres Prestation / Origine dans la liste, répartition sur 12 mois au tableau de bord, colonnes dans l’export CSV.
- Demandes antérieures : colonnes vides interprétées (type déduit du circuit ou du véhicule, origine = site).

**Phase 4 réalisée (suivi client et négociation)** (`web/src/lib/crm.ts`, `crm-actions.ts`, `crm-clients.ts`) :

- **Nouveau dossier** (`/admin/demandes/nouvelle`, bouton dans la liste des demandes, équipe uniquement) : saisie d’un client arrivé par WhatsApp, téléphone, e-mail, rencontre ou recommandation ; e-mail facultatif (téléphone ou e-mail obligatoire), circuit, dates, voyageurs, véhicule, statut de départ « Client contacté » ou « Nouveau ». Aucun e-mail n’est envoyé à la création ; le premier échange est ajouté au journal. Le dossier suit ensuite le parcours habituel.
- **Journal des échanges** sur chaque demande : canal (WhatsApp, Téléphone, E-mail, Rencontre, Autre), sens (le client nous a contactés / nous l’avons contacté), date (heure de Madagascar), résumé, auteur. Historique non modifiable.
- **Négociation** sur chaque demande : prix proposé, remise et motif (obligatoire en cas de remise) ; option pour reporter « prix − remise » comme montant total du devis (base de l’acompte et de la comptabilité). Colonnes ajoutées à l’export CSV.
- **Clients** (`/admin/clients`, menu de l’Admin) : demandes regroupées par e-mail (ou téléphone pour les dossiers sans e-mail), nombre de demandes, voyages confirmés, montant confirmé, origine, dernière activité, recherche ; fiche client avec boutons WhatsApp / appel / e-mail, toutes ses demandes et le journal de ses échanges.
- **Raccourcis d’affectation** : à côté de « Chauffeur : non affecté », « véhicule non choisi » ou « véhicule non précisé » (fiche demande, planning, comptabilité, chauffeurs), une petite icône orange mène directement au bloc « Chauffeur et véhicule » de la demande (choix du chauffeur et du modèle de véhicule) ou à la fiche du chauffeur ouverte en modification.
- **Phase 5, étape 1 (paiements, reçus, PDF)** (`web/src/lib/payment-actions.ts`, `web/src/lib/pdf/`) :
  - **Paiements multiples** sur chaque demande (bloc « Paiements et reçus ») : nature (acompte, solde, autre), montant dans la devise du devis, montant réellement encaissé facultatif (ex. Ariary), date, référence Mobile Money, note. Reçu numéroté par année (`RC-2026-0001`). « Acompte reçu » et « Solde reçu » se cochent automatiquement quand les montants sont atteints (jamais décochés automatiquement). Un paiement saisi par erreur est **annulé** par le super admin avec un motif, jamais supprimé.
  - Acompte coché avant cette version : compté comme payé (sans reçu numéroté).
  - **PDF** aux couleurs d’ANABO, dans la langue du client (FR / EN / IT) : devis (joint à l’e-mail « Devis envoyé »), reçu de paiement (joint à l’e-mail envoyé au client à chaque paiement, case à cocher), confirmation de réservation (jointe quand l’acompte est atteint). Boutons « Devis PDF » et « Réservation PDF » en haut de la fiche ; bloc « Mes documents » sur la page de suivi du client (lien signé). Bibliothèque `pdf-lib` (JavaScript pur, intégrée à l’archive, rien à installer sur le serveur).
- **Phase 5, étape 2 (documents)** (`web/src/lib/documents.ts`, `document-actions.ts`) :
  - **Bloc « Documents »** sur chaque demande : l’équipe ajoute un fichier (preuve de paiement, passeport, billet, facture, autre ; PDF, JPG, PNG, WEBP ou HEIC, 8 Mo maximum), peut le rendre **visible par le client**, et le consulte en un clic. Seul le super admin peut **retirer** un document (masqué, jamais effacé).
  - **Dépôt par le client** depuis sa page de suivi (lien signé) : preuve de paiement, passeport, billet ou autre, avec un message. Garde-fous : 20 documents par demande, 10 envois par heure. L’équipe est prévenue (notification, e-mail, cloche « Documents reçus des clients » → `/admin/demandes?suivi=documents`) ; un document est marqué « vu » dès qu’il est ouvert. Lien « Enregistrer le paiement » à côté d’une preuve de paiement.
  - **Stockage** : dossier privé `~/anabo-documents` du serveur (en dehors du site, jamais accessible par une adresse web, conservé lors des déploiements, inclus dans les sauvegardes du compte cPanel ; modifiable avec la variable `DOCUMENTS_DIR`). Le type réel du fichier est vérifié d’après son contenu, pas son extension.
- **Guide de chaque page** (`AdminPageGuide`, textes dans `src/lib/admin-guides.ts`) : bloc « Guide de la page » repliable (fermé par défaut) en haut de chaque page de l’Admin : à quoi sert la page, ce qu’on y voit, ce qu’on peut y faire. Choisi d’après l’adresse ; guide « Mes voyages » pour un compte Chauffeur. À mettre à jour quand une page change.
- **Fiche d’une demande en 7 rubriques** (`DossierTabs`, `EditDisclosure`) : en-tête fixe (client, statut, référence, résumé du voyage, montant, reste à payer, chauffeur, boutons WhatsApp / Appeler / E-mail / Imprimer / Devis PDF / Réservation PDF / Archiver) puis rubriques 01 Vue d’ensemble (ouverte par défaut), 02 Voyage et devis, 03 Paiements et comptabilité (seul endroit du montant total et de sa ventilation), 04 Documents, 05 Échanges et client (journal, notes privées séparées du devis, fiche client), 06 Organisation (chauffeur, véhicule, modification du voyage), 07 Informations administratives (prestation, origine, historique des modifications, opérations sensibles). Les informations s’affichent en lecture ; les formulaires s’ouvrent avec « Modifier » / « Ajouter ». Les liens directs (`#paiements`, `#documents`, `#affectation`, `#rubrique-…`) ouvrent la bonne rubrique ; « Imprimer » imprime tout le dossier. Le reste à payer est calculé d’après les paiements enregistrés.
- **La plateforme prépare, l’équipe valide** :
  - **Statut « Terminé »** calculé (jamais saisi) pour un voyage confirmé dont la date de retour est passée (`web/src/lib/trip-status.ts`) : badge dans la fiche, la liste (filtre « Terminés »), le planning et la fiche client ; encadré « Voyage terminé » avec ce qui reste à régler (solde, indemnité du chauffeur) ; **archivage proposé**, jamais automatique (badge « À archiver », alerte de la cloche « Voyages terminés à archiver »).
  - **Montant calculé automatiquement** (`web/src/lib/quote-amount.ts`) : estimation de la demande, recalculée si la durée retenue, le véhicule ou le nombre de véhicules changent (retour à vide et tarif spécial éligible compris) ; bouton « Valider ce montant » (recalcul côté serveur, ventilation location / indemnité) ou « Remplacer par le montant calculé » si un autre montant est enregistré.
  - **Brouillon du devis** (`web/src/lib/quote-draft.ts`) dans la langue du client (FR / EN / IT), avec la voix de Vonjy et uniquement les faits de la fiche ; « Valider ce brouillon » ou « Modifier le brouillon » (pré-rempli).
  - **« Valider et envoyer le devis »** quand le texte et le montant sont prêts : seul déclencheur de l’e-mail au client.
  - **Page « À valider »** (`/admin/a-valider`, menu) : devis à préparer (valider le montant, le brouillon, envoyer), acomptes attendus, documents reçus, voyages terminés à archiver.
  - **Statut « Contacté » automatique** quand un premier échange est noté au journal d’une nouvelle demande (aucun e-mail).
- **Smartphone (Admin)** : barre du haut fixe (menu, ANABO, cloche) à la place du bouton flottant ; dans la fiche d’une demande, navigation « ◀ liste déroulante des rubriques ▶ » (repères compris), barre collante sous la barre du haut ; encadré « Prochaines actions » en tête de la Vue d’ensemble (calculé d’après l’état du dossier, liens vers la bonne rubrique) et dernier échange. Liens directs vérifiés sur smartphone et grand écran (`#paiements`, `#documents`, `#affectation`, `#devis`, `#notes`, `#montant`, `#statut`, `#preparation`, `#rubrique-…`).
- **Smartphone (site public)** : seul le bouton WhatsApp flotte en bas à droite, un petit « + » déplie l’appel, l’e-mail et le haut de page (plus de boutons sur le texte) ; libellés des repères des circuits sans coupure (« PROGRAMME »).
- **Affichage Simple / Avancé** : interrupteur en haut du menu de l’Admin, choix mémorisé sur l’appareil (cookie `anabo-admin-mode`), avancé par défaut pour le super admin, simple pour les admins. En mode simple, le menu garde Tableau de bord, Demandes, Planning, Chauffeurs et Mon compte ; Clients, Comptabilité, Prix, Promotions, Paiement et Utilisateurs passent sous « Plus d’options ». Aucune fonction n’est retirée.
- **Pages Conditions de paiement et Annulation** : rafraîchies toutes les 5 minutes en production (`revalidate = 300`), pour toujours afficher les réglages de paiement à jour, même si la base n’était pas joignable au moment du build.
- **Clients sans e-mail** : aucun e-mail automatique n’est tenté (statut, acompte, modification de voyage) ; l’Admin rappelle de partager le lien de devis par WhatsApp.

Règles : préserver l’existant (My Way, connexion Google, formulaires, base), FR / EN / IT, contenus et médias conservés ; aucune modification, migration, validation Git ou mise en production sans accord.

Points d’attention relevés par l’audit : les migrations appliquées par scripts phpMyAdmin ne figuraient pas dans `_prisma_migrations` — corrigé le 14/12/2026 par le script de réconciliation (voir Base de données), mais la production reste modifiée uniquement par phpMyAdmin ; les limites de tentatives sont désormais partagées en base (0025) ; le dépôt de documents par les clients vérifie le lien et le quota avant de lire le fichier (8 Mo maximum, refus si le comptage échoue) ; le build peut manquer de mémoire (`NODE_OPTIONS=--max-old-space-size=4096 npm run build`).

**Documents** (D:\Vonjy) : `Livraison-ANABO-Roadtrip-20261204-complet.docx/.pdf` (état actuel, règles, architecture, déploiement, audit, feuille de route) et `Guide-Sanity-facile-ANABO-Roadtrip-20261204.docx/.pdf` (recettes pas à pas pour modifier le contenu).

**Sauvegarde complète du 04/12/2026** : `D:\Vonjyackups\projet-20261204` (historique Git, fichiers du projet, documents Sanity, tables de la base ; mode d’emploi dans `LISEZMOI-restauration.md`).

## Stack technique

- **Application web** : Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, next-intl.
- **CMS** : Sanity Studio v4 avec `next-sanity` 11.
- **Base de données** : MariaDB avec Prisma 6 (demandes, tarifs, utilisateurs, paramètres).
- **E-mails** : Resend. **Authentification** : Auth.js (sessions JWT).
- **Hébergement** : Simafri (cPanel / Passenger). Studio hébergé par Sanity.
- **Dépôt** : monorepo npm (`web`, `studio`).

## Structure du projet

- `web/` : application Next.js (`src/app`, `src/components`, `src/lib`, `messages/` pour les textes d’interface FR/EN/IT).
- `web/prisma/` : schéma, migrations (`migrations/`) et scripts SQL pour phpMyAdmin (`deploy/`).
- `studio/` : Sanity Studio, schémas et configuration.
- `docs/` : documentation et décisions techniques.

## Prérequis

- Node.js 20 ou plus récent, npm 10 ou plus récent.
- Une base MariaDB/MySQL accessible et un projet Sanity.

## Installation et démarrage

```bash
git clone https://github.com/LeMizoo/anabo.git
cd anabo
npm run install:all
cp web/.env.example web/.env.local   # puis compléter les valeurs
npm run dev:web      # http://localhost:3000
npm run dev:studio   # dans un second terminal
```

### Variables d’environnement (`web/.env.local`)

Ne jamais committer ces fichiers. Variables utilisées :

- Sanity : `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`, `NEXT_PUBLIC_SANITY_API_VERSION`, `SANITY_API_READ_TOKEN`, `SANITY_REVALIDATE_SECRET`
- Site : `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SITE_NAME`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_TRIPADVISOR_URL`
- E-mails : `RESEND_API_KEY`, `CONTACT_EMAIL`, `RESEND_WEBHOOK_SECRET` (secret de signature du webhook Resend, `whsec_…`), `EMAIL_DNS_SERVERS` (facultatif : serveurs DNS pour vérifier les adresses, par exemple `1.1.1.1,8.8.8.8`)
- Base et authentification : `DATABASE_URL`, `AUTH_SECRET`, `AUTH_URL`, `AUTH_TRUST_HOST`, `AUTH_GOOGLE_CLIENT_ID`, `AUTH_GOOGLE_CLIENT_SECRET`
- Notifications push et tâches planifiées : `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`

## Build et vérifications

```bash
cd web
npm run lint
npm run type-check
npm run build
```

## Base de données

Les migrations Prisma sont dans `web/prisma/migrations/` (0001 à 0025) et les scripts de production correspondants dans `web/prisma/deploy/` (0009 à 0025). En production, la base est modifiée **uniquement** en exécutant dans phpMyAdmin, après sauvegarde, le script correspondant (tables préfixées `anabomg1_anabo_roadtrip`), **avant** de déployer la version qui l’utilise.

- 0009 (règles de retour à vide paramétrables) : appliquée.
- 0010 (rôle Chauffeur, `AdminUser.driverId`, `QuoteRequest.balancePaidAt`) : appliquée le 27/11/2026.
- 0011 (ventilation comptable : `vehicleAmount`, `driverAmount`, `otherAmount`, `driverPaidAt`) : appliquée le 27/11/2026.
- 0012 (`VehicleType.fleetCount` ; flotte au 30/11/2026 : 5 Toyota Prado, 3 Hyundai Grand Starex ; doublon `minivan2` désactivé) : appliquée et données vérifiées en production le 01/12/2026.
- 0013 (comptes Google des clients et panier persistant My Way) : `web/prisma/deploy/0013_customer_accounts_my_way_phpmyadmin.sql` ; appliquée (tables vérifiées en production le 02/12/2026).
- 0014 (paramètres carburant et distances de retour routier) : `web/prisma/deploy/0014_fuel_estimate_phpmyadmin.sql` ; appliquée (table et colonnes vérifiées en production le 02/12/2026). Valeurs initiales : 4 800 MGA/L et 16 L/100 km. Renseigner les distances des circuits dans leur document français Sanity, ainsi que les distances de retour dans Admin > Gestion du parc. 200 km sont ajoutés pour chaque circuit du voyage. Distances des 10 circuits renseignées (02 et 03/12/2026) : valeurs du programme et estimations provisoires pour les étapes sans kilométrage, détaillées jour par jour dans `docs/referentiel-kilometrique.md` ; distances de retour à vide enregistrées (950, 670, 880/910 et 450 km).
- 0015 (protection du clic droit, table `SiteProtectionSettings`) : `web/prisma/deploy/0015_site_protection_phpmyadmin.sql`, à exécuter avant d’activer l’interrupteur du tableau de bord ; sans la table, la protection reste désactivée.
- 0016 (historique des modifications de voyage, table `QuoteModification`) : `web/prisma/deploy/0016_quote_modifications_phpmyadmin.sql` ; table présente en production (vérifiée le 03/12/2026).
- 0017 (réductions des promotions, table `PromotionRate`) : `web/prisma/deploy/0017_promotion_rates_phpmyadmin.sql` ; table présente en production (vérifiée le 04/12/2026).
- 0018 (tarifs promotionnels par véhicule et affichage « dès X € », colonnes `specialRates` et `showSpecialPrice` de `PromotionRate`) : `web/prisma/deploy/0018_promotion_special_rates_phpmyadmin.sql` ; appliquée (vérifiée le 04/12/2026).
- 0019 (type de prestation et origine du contact : colonnes `serviceType`, `contactSource`, `sourceDetail` de `QuoteRequest`) : `web/prisma/deploy/0019_quote_service_source_phpmyadmin.sql` ; appliquée (colonnes vérifiées en production le 04/12/2026).
- 0020 (journal des échanges et négociation : table `QuoteInteraction`, colonnes `proposedAmount`, `discountAmount`, `discountReason` de `QuoteRequest`) : `web/prisma/deploy/0020_quote_interactions_negotiation_phpmyadmin.sql` ; table et colonnes présentes en production (vérifiées le 04/12/2026).
- 0021 (paiements multiples et reçus : table `QuotePayment`) : `web/prisma/deploy/0021_quote_payments_phpmyadmin.sql` ; table présente en production (vérifiée le 04/12/2026).
- 0022 (documents des demandes : table `QuoteDocument`) : `web/prisma/deploy/0022_quote_documents_phpmyadmin.sql` ; table présente en production (vérifiée le 04/12/2026).
- 0023 (carburant compris : colonnes `FuelPricingSettings.mgaPerEur` et `QuoteRequest.fuelAmount`, prix du litre réglé à 4 200 Ar) : `web/prisma/deploy/0023_fuel_included_phpmyadmin.sql` ; à exécuter avant le déploiement du 10/12/2026, puis saisir le taux « 1 € = … Ar » dans Admin > Gestion du parc.
- 0024 (véhicules de la flotte : table `FleetVehicle`, colonne `QuoteRequest.assignedVehicleId`) : `web/prisma/deploy/0024_fleet_vehicles_phpmyadmin.sql` ; à exécuter avant le déploiement, puis enregistrer les véhicules dans Admin > Gestion du parc, onglet Véhicules, sous chaque catégorie.
- 0025 (compteurs de tentatives partagés, table `RateLimit`) : `web/prisma/deploy/0025_rate_limits_phpmyadmin.sql` ; à exécuter avant le déploiement du 14/12/2026. Les limites (connexion Admin : 5 échecs par 15 min ; recherche d’un devis : 10 essais par 15 min, par adresse IP et par référence) sont stockées en base et valent donc pour tous les processus Passenger. Sans la table, le site retombe sur des compteurs en mémoire (avertissement unique dans `stderr.log`). L’adresse du visiteur est la **dernière** valeur de `X-Forwarded-For` (celle ajoutée par Apache), jamais la première, que le visiteur peut falsifier (`trustedClientIp` dans `web/src/lib/rate-limit.ts`).
- Réconciliation de `_prisma_migrations` : `web/prisma/deploy/reconcile_prisma_migrations_phpmyadmin.sql` enregistre les migrations 0001 à 0025 comme appliquées (sans rien modifier d’autre ; peut être relancé sans risque ; le SELECT final doit lister 25 lignes). Après chaque nouvelle migration, régénérer ce script pour qu’il inclue la nouvelle ligne. Même réconciliée, la base de production reste modifiée par les scripts phpMyAdmin, pas par `prisma migrate deploy`.

## Déploiement (production)

> **Nouveau serveur depuis le 07/12/2026** : l’hébergement Simafri est passé de cPanel à **DirectAdmin** (<https://web3.simafri.cloud/evo/>). Le site accède à la base sur `localhost`. Le port MySQL n’est plus ouvert sur Internet : depuis un poste de développement, la base se joint par un tunnel SSH (`ssh -N -L 3307:127.0.0.1:3306 anabomg1@anabo.mg`, puis hôte `127.0.0.1`, port `3307`), après avoir ajouté sa clé dans DirectAdmin → Advanced Features → SSH Keys.
>
> **Tâche planifiée** (DirectAdmin → Cron Jobs, créée le 07/12/2026) : chaque jour à 8 h (heure de Madagascar), `curl --silent -H "x-cron-key: …" https://roadtrip.anabo.mg/api/cron/admin-reminders`. La valeur de `CRON_SECRET` est uniquement dans le `.env` du serveur.

1. Construire en local : `cd web && npm run build`.
2. Créer l’archive : `tar --exclude='.next/cache' -czf next-build-AAAAMMJJ.tar.gz .next geoip public/admin-sw.js public/videos/rn7.mp4 public/videos/valahara.mp4 public/sary/vonjy-accueil.jpeg` (`geoip` : base IP vers pays, voir « Langue selon le pays »).
3. L’envoyer dans `~/roadtrip.anabo.mg/` sur le serveur, puis :

```bash
cd ~/roadtrip.anabo.mg && A=next-build-AAAAMMJJ.tar.gz && test -f "$A" && { if [ -d .next ]; then rm -rf .next.old && mv .next .next.old; fi; } && tar -xzf "$A" && { [ -d .next.old/static ] && cp -rn .next.old/static/. .next/static/ || true; } && cat .next/BUILD_ID && : > stderr.log && touch tmp/restart.txt && sleep 15 && tail -n 20 stderr.log
```

La copie `cp -rn .next.old/static/. .next/static/` garde les fichiers JavaScript de la version précédente : un onglet ou l’application installée ouverts avant la mise à jour continuent de fonctionner (sinon : « Refused to execute script… MIME type ('text/html') », car le fichier demandé n’existe plus et le serveur renvoie une page 404). Les noms de fichiers étant uniques, rien n’est écrasé.

En cas de problème : `rm -rf .next && mv .next.old .next && touch tmp/restart.txt`.

Le Studio se publie avec `npm run deploy:studio`. Les modifications de contenu Sanity sont visibles sur le site sans redéploiement.

**Connexion Google : active en production depuis le 02/12/2026** (projet Google Cloud `roadtrip-anabomg`, application publiée « En production », type Externe, accès `openid`, `email`, `profile` ; identifiant OAuth « Application Web » ; variables renseignées dans le `.env` du serveur). La vérification de la marque (nom et logo) demande que `roadtripanabomg@gmail.com` soit propriétaire du domaine dans Search Console (validation DNS du domaine `anabo.mg` conseillée) ; elle n’est pas nécessaire au fonctionnement. Pour recréer la configuration, utiliser le compte de gestion Google `roadtripanabomg@gmail.com` afin de créer un OAuth Client ID de type **Web application** dans Google Cloud Console. Autoriser l’URI de redirection `https://roadtrip.anabo.mg/api/auth/callback/google`, puis renseigner le Client ID et le Client Secret dans `AUTH_GOOGLE_CLIENT_ID` et `AUTH_GOOGLE_CLIENT_SECRET` dans le `.env` du serveur et redémarrer (`touch tmp/restart.txt`), sans redéploiement. L’adresse e-mail est le compte qui gère l’application OAuth, pas le Client ID ni le secret. Configurer également `http://localhost:3000/api/auth/callback/google` en développement.

Le compte rendu de la livraison des vidéos gérées par Sanity (archive, BUILD_ID et état des déploiements) est dans [docs/livraison-videos-sanity-2026-12-01.md](docs/livraison-videos-sanity-2026-12-01.md).
Le compte rendu de la livraison de l’espace client My Way (archive, BUILD_ID et prérequis de production) est dans [docs/livraison-my-way-2026-12-02.md](docs/livraison-my-way-2026-12-02.md).

## Référencement

- `sitemap.xml` généré depuis Sanity (60 URL, versions FR/EN/IT liées par `hreflang`) ; les pages redirigées en sont exclues.
- Balises canoniques par page, HTTPS forcé (HSTS), métadonnées rendues côté serveur.
- Après un déploiement important : renvoyer le sitemap dans Google Search Console et demander l’indexation des pages modifiées.

## Charte graphique

- **Polices** : Outfit pour tout le site, Fraunces italique pour la fin des titres (`AccentTitle`, automatique : dernière proposition ou dernier mot). Les polices choisies dans Sanity sont ramenées à la charte (`tailwind.config.ts`).
- **Logo** : `web/public/images/logo.svg`, vrai dessin vectoriel (anneau jaune `#FED604` et disque `#F5EDEA` en ellipses, contour de Madagascar et textes en brun doré `#946612`, 4x4, route et « ROAD TRIP » en noir `#0C0705`), fond transparent hors du cercle. Le même fichier est le logo et le favicon dans Sanity (Réglages du site) et sert de favicon (`web/src/app/icon.svg`, `favicon.ico` 16 à 64 px). `logo.png` (752 px, transparent) en est tiré. Les icônes d’application (`public/app-icons`) et les APK gardent l’ancien rendu PNG du même logo.
- **Couleurs** : encre `#13302A` (`ink`), accent terre rouge `#BA4A0C` (`accent`, survol `#9E3D0A`), fond crème `#FAF7F2` / `#F6F1E9` (`cream`) ; Footer et Header défilé en encre `#13302A`.
- **Qualité** : accessibilité Lighthouse 100 visée sur le public et l’Admin. Textes secondaires au minimum `text-ink/70` (public) et `text-gray-500` (Admin sur fond blanc), zones tactiles de 24 px minimum pour les points des carrousels, boutons-icônes avec `aria-label`, titres dans l’ordre (h2 → h3).
- **Header au défilement et Footer** : dès que la page défile (plus de 16 px), le Header passe au vert forêt de la charte `#13302A` (`ink`, même fond que le bloc « Un voyage pensé selon vos envies ») avec textes blancs, liens et soulignés en `accent-light`, bouton de devis en `btn-accent` (attribut `data-scrolled`). Menu mobile ouvert : fond clair conservé. Le Footer utilise le même vert (`bg-ink`), textes `text-white/75`, surtitres et survols `accent-light` (orange clair, bleu ciel en saison des pluies).
- **Photos lentes** : tant qu’une photo `next/image` en `fill` n’est pas arrivée, le petit Prado roule à sa place (`public/loader-4x4.svg`, version fixe `loader-4x4-static.svg` si le visiteur réduit les animations ; fichiers générés depuis `Prado4x4Icon`). Calque `::after` du cadre de la photo, au-dessus d’un voile sombre et sous les textes ; retiré dès que l’attribut `data-loaded` est posé par `imageLoadingScript` (`src/lib/image-loading.ts`, script du `<head>`). Dans un diaporama, retiré dès la première photo chargée. Hauteur réglable par `--loader-y` (en bas du visuel sur mobile dans `SplitHero`).
- **Chargement et erreurs** : `app/[locale]/loading.tsx` (Prado roulant sur une onde, `RoadLoader`), `app/[locale]/error.tsx` (page trilingue avec « Réessayer »), `app/admin/(protected)/loading.tsx` (squelette `.skeleton`) et `error.tsx` (Réessayer / Tableau de bord).
- **Composants** : hero en deux volets (`SplitHero`), boutons `btn-accent`, `btn-ink`, `btn-outline`, surtitres `eyebrow` (`web/src/app/globals.css`).
- **Animations** : l’icône Prado 4x4 (`web/src/components/ui/Prado4x4Icon.tsx` : carrosserie à la couleur courante — terre rouge ou encre —, détails crème, roues encre) roule sur les ondes du hero (grand écran), parcourt les étapes du circuit et suit la frise du programme, qui se remplit au défilement ; toutes désactivées si le visiteur demande de réduire les animations.
- **Diaporama** : composant `Lightbox` (`web/src/components/ui/Lightbox.tsx`), réutilisable pour d’autres galeries.

## Conventions de contenu

- **Pages juridiques** : textes FR/EN/IT dans `web/src/lib/legal-pages.ts` ; identité officielle (nom commercial, raison sociale, activité, domaines, coordonnées, NIF, STAT et hébergeur) dans `LEGAL_IDENTITY` (`web/src/lib/contact.ts`). Le nom de marque et le descriptif utilisés dans les métadonnées et le site sont définis dans `web/src/lib/site.ts`. Contenus tiers soumis au consentement : le bloc d’avis Tripadvisor (widget Jotform) et les cartes Google Maps des itinéraires ; aucun cookie de mesure d’audience. Toute nouvelle intégration tierce doit passer par une catégorie de `src/lib/consent.ts`.

- **Voix** : c’est toujours Vonjy qui parle (« je », « mon équipe et moi »), jamais « Vonjy et son équipe ».
- Chaque contenu existe en FR, EN et IT ; italien au tutoiement.
- Idées de circuits, parcs, réserves, hébergements et restaurants curatés : `web/src/lib/anabo-curated-content.ts`. Les lieux s’affichent sur les pages associées par `circuitSlugs` ; `alsoCategories` permet de signaler les hébergements qui proposent aussi un restaurant sans créer de fiche en doublon. Les images non renseignées utilisent les placeholders existants.
- Chaque photo de galerie a une légende, qui sert aussi de texte alternatif.
- Tarifs et règles commerciales : modifiés uniquement dans **Admin > Gestion du parc**, puis répercutés dans la FAQ si nécessaire.
- **Photo de Vonjy** : partout où Vonjy est présenté, c'est la même photo que sur l'accueil (`vonjy-accueil.jpeg`). Les photos d'étape utilisent de préférence une photo nommée d'après le lieu (`public/sary/`, ex. `Marojejy.jpg`, `mer-emeraude-…`).
- **Présentation de Vonjy et badge de l'accueil** : Studio > Paramètres du site > onglet « Accueil – Vonjy » (photo avec point focal, textes FR/EN/IT). Un champ vide garde le texte du fichier de traduction (`messages/*.json`, clés `home.vonjy*`).
- **Ce qui se modifie dans Sanity ou non** : `docs/sanity-modifiable.md`.
- **Document de livraison** (structure du site et tutoriel Sanity Studio avec exemples) : `D:\Vonjy\Livraison-ANABO-Roadtrip-20261203-structure-sanity.docx` / `.pdf`.
- **Kilométrages** : `docs/referentiel-kilometrique.md`. Il contient le détail jour par jour, avec la mention programme ou estimation. Les totaux sont dans le champ « Distance totale (km) » de chaque circuit (FR) ; les retours à vide sont dans Admin > Prix.
- **Cartes « voyage »** (`components/ui/TripCard.tsx`) : grande photo arrondie, titre sur la photo, pastille de durée (Admin), bouton rond. Elles servent pour « Idées de circuits » et pour les blocs Cartes de Studio dont chaque carte a une photo, un titre et un lien. Les anciennes idées du code déjà publiées dans Sanity sont écartées (`CURATED_TO_SANITY_SLUG`).
- **Puces « Sur cette page »** (`CircuitSectionNav`) : numérotées, avec compteur, flèches et fondus sur les bords. Elles servent sur les circuits et sur toutes les pages à sections (elles remplacent la liste « Aller à une section »). FAQ en cartes avec un bouton +.
- **Modification d’un voyage** (fiche d’une demande > « Modifier le voyage », `web/src/lib/trip-modification.ts`) : **réservée au SUPER_ADMIN (Vonjy)** ; un admin voit l’historique, un chauffeur n’y a pas accès. Le cas est déterminé automatiquement : avant l’acceptation du devis (libre), après l’acceptation et avant le départ (**force majeure uniquement**, case à cocher obligatoire), pendant le séjour (**accord commun Vonjy – client**, case obligatoire). Circuit, dates et montant peuvent changer ; motif obligatoire, visible par le client. Après l’acceptation, le client reçoit un e-mail et accepte la modification depuis sa page de suivi ; la demande reste « Confirmée » et la première acceptation reste la référence du délai de 15 jours. Historique complet (avant / après, motif, auteur, acceptation). Règles publiées sur `/annulation#modification` et dans la FAQ (thème Annulation).
- **Protection du clic droit** : interrupteur sur le tableau de bord (SUPER_ADMIN uniquement). Quand il est activé, le clic droit et le glisser-déposer des images sont bloqués sur le site public ; les champs de saisie et l'admin ne sont pas concernés. Réglage dans la table `SiteProtectionSettings` (migration 0015, script `prisma/deploy/0015_site_protection_phpmyadmin.sql`), lu par `/api/site-protection` (cache 60 s). Sans la table, la protection reste désactivée.
- **Boutons flottants** : WhatsApp, appel, e-mail, retour en haut (petits, libellé au survol). Ils se règlent avec « Bouton WhatsApp flottant » dans les Paramètres du site.
- **Liens et boutons** : une petite icône précède le libellé (`components/ui/LinkIcon.tsx`, choisie selon la destination puis le libellé). Exceptions : les liens au milieu d'une phrase, les pastilles « Sur cette page » et les boutons qui ne sont qu'une icône.
