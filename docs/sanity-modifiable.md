# Ce qui se modifie dans Sanity Studio, et ce qui ne s'y modifie pas

État au 30 décembre 2026. Une modification publiée dans Studio apparaît sur le site en quelques secondes, sans déploiement : Sanity prévient le site (webhook « Revalidation Next.js » vers `/api/revalidate`), qui vide son cache. Sans ce signal, le cache se renouvelle de lui-même toutes les 5 minutes.

## 1. Modifiable dans Sanity Studio

### Pages (FR, EN, IT) : accueil, circuits, Madagascar, galerie, conseils, à propos, FAQ, sur mesure…
- Titre, adresse (slug), langue, type de page.
- SEO : titre, description, image de partage. Une description de plus de 160 caractères (ou un titre de plus de 60) affiche un avertissement avec le nombre de caractères, mais **ne bloque plus la publication** (21/12/2026).
- Image principale et son texte alternatif : photo des cartes (Idées de circuits, Circuit de l'année) et image de partage (Facebook, WhatsApp) quand l'image Open Graph est vide. **La grande photo en haut de la page vient du bloc Hero**, pas de l'image principale.
- Accroche et résumé des cartes « Idées de circuits ».
- Circuits :
  - étapes du parcours (frise),
  - distance totale (km), utilisée par le calcul du carburant,
  - durées par étape.
- Tous les blocs de contenu : ajout, suppression, ordre, masquage, ancre.
  - Hero : titre, sous-titre (la 1re ligne s'affiche en italique), image. Boutons : quatre, fixes sur toutes les bannières (Car pricing, Estimated price, Create my trip, WhatsApp me) ; leur texte se change dans Textes du site.
  - Texte + image : programmes « Jour N », étapes et km écrits dans le texte, bouton.
  - Cartes : dont les tarifs des véhicules (« 4x4 SUV — 60 € / jour »).
  - Points forts, engagements, alternance.
  - Galeries : galerie, puzzle et diaporama « Madagascar en images », bandeau défilant.
  - Carrousel 3D, appel à l'action, FAQ, avis, vidéo, titre.
  - Formulaire de contact, formulaire « sur mesure », widget Tripadvisor.
- Couleurs et tailles des titres de bloc.
- **Avertissements jaunes** (30/12/2026) : Studio prévient quand un bouton ou une carte mène vers une page qui n’existe pas (écrire `/tour-ideas`, sans la langue) et quand une photo n’a pas de texte alternatif. Ils ne bloquent pas « Publish ».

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
- **Onglet « Menus »** (21/12/2026) : menu de l'en-tête, liens du pied de page et liens juridiques. Pages choisies dans une liste (aucun lien cassé possible), ordre par glisser-déposer, libellé facultatif par langue, « Masquer ce lien ». Une liste vide garde le menu d'origine ; « Promotions » reste caché tant que les offres sont désactivées.
- **Onglet « Identité légale »** (21/12/2026) : nom commercial, raison sociale, activité, adresse, téléphone, e-mail, NIF, STAT, domaines, hébergeur. Repris dans les pages juridiques, le pied des devis, reçus et fiches PDF, et les données Google. Un champ vide garde la valeur d'origine ; ne changer qu'avec un document officiel.
- L'ancien onglet « Accueil – Vonjy » est masqué depuis le 21/12/2026 : tout se modifie dans la page **Accueil** (voir ci-dessous).

### Textes du site (nouveau, 21/12/2026)
- Document unique **« Textes du site (boutons, formulaires, menus…) »** dans le menu de Studio : **tous les libellés du site public**, rangés en onglets (Général, Accueil et blocs, Circuits, Offres, Formulaires, Devis et prix, Compte et My Way, Cookies). Une rubrique repliable par élément, les trois langues côte à côte.
- Chaque champ montre en gris le texte actuel. **Champ vide = texte d'origine.** Les repères entre accolades (`{days}`, `{name}`, `{year}`…) doivent rester exactement : Studio refuse la publication sinon, et le site ignore un texte mal formé.
- Exemples : « Demander un devis », boutons WhatsApp me / Écrivez-moi, formulaires de devis et de contact, détail du prix, My Way et Mon compte, bandeau cookies, page 404, vœux de fin d'année, « Invités au départ, amis à la fin ! ».
- Une nouvelle phrase ajoutée au site apparaît ici au prochain déploiement du Studio (les champs viennent de `web/messages/*.json`). Code : `web/src/lib/site-texts.ts` (fusion à chaque requête, cache `sanity`), `copy.ts`, `copy-server.ts`, `use-copy.ts`.
- **Guides des formulaires (30/12/2026)** : Formulaires > **guide de la demande de devis**, **guide de la page Sur mesure**, **guide du message de contact**, au « tu ». Les titres et les numéros des étapes ne se saisissent pas ici : ils reprennent ceux du formulaire. Garder `{button}` et `{box}` : le nom du bouton et de la case s'y mettent tout seuls.
- Restent dans le code : e-mails, PDF, Admin, et pour le mini Vonjy seulement la page où chaque conseil s’affiche et son lien (`lib/public-news.ts`).
- **Mini Vonjy (29/12/2026)** : Général > **Mini Vonjy « Salama » (bulle et conseils)** : les deux phrases de la bulle, et les **6 conseils de Vonjy** (titre, texte, lien de chacun : `tip_circuit_…`, `tip_combine_…`, `tip_escapes_…`, `tip_free_…`, `tip_custom_…`, `tip_price_…`), au « tu ». Les textes du code restent la valeur par défaut : un champ vide dans Sanity reprend le texte du code.

### Page Accueil : présentation de Vonjy (21/12/2026)
- Bloc **« Présentation de Vonjy »** dans les blocs de la page Accueil de chaque langue : photo (point focal) et texte alternatif, surtitre, titre, texte, « Point fort – carte 1 / carte 2 », lien vers le profil, bouton « À propos ». Il peut être déplacé ou masqué comme les autres blocs.
- Bouton « TripAdvisor review » de l’accueil (29/12/2026, à la place de « Local & experienced. ») : champ **Badge (accueil)** du bloc Hero, pris en compte seulement s’il contient « TripAdvisor ». Le **Hero de l'accueil** est un bloc comme les autres : il se déplace, se masque et se modifie dans la page Accueil.
- Blocs **« Circuit de l'année »** et **« Offres du moment »** : placés sous la présentation, ils se déplacent comme les autres blocs. Le circuit lui-même se choisit toujours dans Paramètres du site > Marketing ; les offres restent cachées tant que « Afficher les offres » est décoché.
- **Nombre de colonnes** (1 à 4) dans « Réglages de la section » de chaque bloc : utilisé par les blocs en grille (points forts, engagements, cartes, galerie, avis en grille, offres). Sur téléphone : une colonne. Vide = disposition d'origine.
- **Bannières (Hero)** (29/12/2026) : les champs du bouton sont masqués dans Studio, car les quatre boutons sont fixes. Leurs textes : Textes du site > Accueil et blocs > Grande image (Hero), et Général pour « Estimated price » et « WhatsApp me ».
- **Case « Estimated price »** à côté de « Réserver mon voyage » (29/12/2026, remplace « Dès … ») : automatique, rien à saisir.
- **Italique** (29/12/2026) : tout texte mis en italique dans Sanity prend la couleur de la saison (orange ou bleu).
- **Bouton « Estimated price »** (nouveau, 29/12/2026), deux façons de le placer sur n'importe quelle page faite de blocs :
  - **entre deux sections** : « Ajouter un bloc » > Contact et devis > Bouton « Estimated price » ; choisir la position (gauche, centre, droite) et, si besoin, un circuit ;
  - **sous une section existante** (les bannières l'ont déjà) : ouvrir le bloc > « Réglages de la section » > « Bouton Estimated price sous cette section ». Pour le retirer : « Aucun ».
  - Il ouvre la demande de devis ; sur la page d'un circuit, ce circuit est déjà choisi. Texte : Textes du site > `quoteBar` > `estimatedPrice`. À faire dans chaque langue (FR, EN, IT).
- Un champ vide garde le texte d'origine du site.

- **Onglet « Marketing » : « Afficher les offres et promotions »**, décoché depuis le 21/12/2026. Décoché, le site ne montre aucune offre (cartes, pastilles « Tarif spécial », page Promotions, lien du pied de page, sitemap) : il met en avant la qualité du service de Vonjy plutôt que la vente de circuits. Les promotions restent enregistrées.

### Circuits : fiches, escapades, lieux et textes (nouveau, 21/12/2026)
Avant, ces contenus étaient écrits dans le code. Ils ont été importés tels quels dans Sanity par un script.
- **Fiche circuit (saison, groupe, parcs)**, une par circuit, reliée aux pages FR/EN/IT par l'adresse (slug), avec « Envies à cocher » dans la liste tant qu’aucune envie n’est choisie (le site utilise alors un réglage d’origine) :
  - groupe « Classic tours » ou « Beyond the classic » et ordre (ordre du slider de l'accueil pour les classiques),
  - case « Bientôt » (pastille et rang de priorité),
  - « Quand partir » : repère de couleur, période idéale et note climat, en 3 langues,
  - parcs MNP visités (liste de « Parc MNP »).
  - **Véhicules adaptés** (nouveau, 23/12/2026) : cases Toyota Prado (4x4), Hyundai Grand Starex, Hyundai County. Les véhicules cochés sont signalés « conseillé pour vos circuits » dans la demande de devis ; un véhicule non coché affiche un conseil, jamais un refus (le client reste libre). Tout décoché = aucun conseil. À remplir par vous, circuit par circuit.
  - **Envies** (nouveau, 29/12/2026) : cases Nature, Faune, Plages, Culture, Photographie, Randonnée, Détente. Elles servent au bouton « Trouve-moi un circuit » de la demande de devis. Tout décoché = réglage d'origine, tiré des textes du circuit.
- **Parc MNP** : nom, page officielle sur parcs-madagascar.com, superficie, espèces de lémuriens et d'oiseaux, UNESCO. Chiffres repris de la page officielle uniquement.
- **Escapade (Short escapes)** : titre, période, durée, résumé, jour par jour, ordre, affichée ou masquée.
- **Lieu à découvrir** (carrousel « Parcs, réserves et bonnes adresses » sous chaque circuit) : nom, spécialité, catégories, ville, région, adresse, photo et sa description, circuits où il apparaît, ordre, affiché ou masqué.
- **Textes des circuits** (un seul document) : « Quand partir » et sa phrase, période par défaut, pastille « Bientôt », titres des groupes, introduction et note des escapades.

Il faut redéployer Studio une fois pour voir ces nouveaux types.

### Pages juridiques (nouveau, 21/12/2026)
Annulation et remboursement, Conditions de paiement, CGU, Confidentialité, Avertissement, Préférences cookies : un document par page et par langue (menu « Pages juridiques », puis la langue).
- Titre, description Google, introduction, note de bas de page, objet de l'e-mail (annulation).
- Sections en texte enrichi : gras, liens, listes à puces ou numérotées, « petit texte » pour les notes.
- Par section : « Ajouter l'identité de l'entreprise » (liste automatique : raison sociale, adresse, NIF, STAT…), « Seulement si un acompte est demandé », présentation en carte ou en encadré doré, ancre (ex. `modification`).
- Repères remplacés automatiquement : `{email}` (lien vers contact@anabo.mg), `{companyPhone}`, et les valeurs de l'Admin `{deposit}`, `{method}`, `{phone}`, `{holder}`. Ne pas les effacer.

### Profil du chauffeur-guide (nouveau, 21/12/2026)
Un seul document, un onglet par langue : description Google, surtitre, nom, sous-titre, présentation, points clés de la carte (icône, intitulé, texte, lien facultatif comme l'INTH), résumé des avis (`{avg}`, `{count}`), « Voyager avec une équipe locale », titres et phrases des circuits, escapades et avis, boutons. Les circuits, escapades et avis viennent de leurs propres rubriques. Ne rien ajouter sans source.

### Avis clients
Nom, texte, photo, note. Les avis s'affichent tels que le client les a écrits : ils ne sont plus traduits (21/12/2026).

### Se repérer et chercher dans Studio (21/12/2026)
- **Modifications non publiées** (30/12/2026), tout en haut du menu : tous les contenus modifiés mais pas encore en ligne, avec la date, ce qui change et un bouton « Ouvrir ». La ligne disparaît après « Publish » ou « Discard changes ».
- Menu de gauche rangé : Modifications non publiées, Paramètres du site, Accueil, Pages des circuits, Autres pages (chacune par langue), Toutes les pages, Circuits (fiches, parcs, escapades, lieux, textes), Profil du chauffeur-guide, Pages juridiques (par langue), Avis clients, Promotions.
- Dans une page, au-dessus des blocs : **champ de recherche** (ex. « baobab », « Jour 3 ») ; un clic sur un résultat ouvre le bloc.
- Barre de recherche du haut : cherche maintenant dans tout le contenu, pas seulement les titres.
- Chaque bloc montre son nom, sa photo et la mention « masqué » s'il est caché ; « Add item » range les blocs par famille, avec une recherche.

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
| Mini Vonjy : page où chaque conseil s’affiche et lien | `lib/public-news.ts` | Non (les textes, eux, sont dans Textes du site) |
| E-mails envoyés aux clients et à l'équipe, fiches et devis PDF | `lib/email.ts`, `lib/pdf/` | Possible plus tard |
| Admin (/admin) | code | Non : outil interne |
| Charte graphique : couleurs, polices, formes des boutons, animations (4x4 sur les ondes), photo du mini Vonjy, les quatre boutons des bannières | code (CSS) | Non recommandé : risque de casser l'harmonie |

### Champs présents dans Studio mais sans effet

- **Typographie** (Paramètres du site) et **« Police du titre / sous-titre »** dans les blocs. La charte impose Outfit et Fraunces, donc le choix d'une autre police ne change rien à l'écran.
- Deux solutions : masquer ces champs pour éviter la confusion, ou rendre les polices réellement réglables.

## 4. Proposition pour tout rendre modifiable sans rien casser

Le principe est le même partout : chaque nouveau champ Sanity est **optionnel**. Tant qu'il est vide, le site affiche le texte actuel. Une erreur de saisie ne peut donc pas casser une page.

1. **Fait** : présentation de Vonjy et badge de l'accueil.
1. **Fait (21/12/2026)** : saisons, groupes, « Bientôt », parcs MNP, escapades et lieux des circuits.
2. **Fait (21/12/2026)** : menu de l'en-tête et du pied de page, avec les liens juridiques.
3. **Fait (21/12/2026)** : identité légale à un seul endroit, reprise dans les pages juridiques, les PDF et les données de référencement.
4. **Fait (21/12/2026)** : pages juridiques en texte enrichi, dans les 3 langues, et profil du chauffeur-guide.
5. **Fait (21/12/2026)** : tous les libellés du site public dans « Textes du site » (boutons, formulaires, My Way, cookies, 404…), Hero de l'accueil déplaçable.
6. Masquer les champs de police inutiles, ou les brancher.

Les textes des formulaires et de My Way sont modifiables, mais un champ vide ou mal formé reprend toujours le texte d'origine : une faute de frappe ne peut pas bloquer une demande de devis. Les e-mails restent dans le code.
