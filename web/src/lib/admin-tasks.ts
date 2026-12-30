import type { AdminLang } from '@/lib/admin-lang-shared'

/**
 * Guide global de l'Admin (/admin/guide) : chaque tâche du quotidien, ses étapes et un lien direct.
 * Une tâche sur une demande précise passe par la liste des demandes avec ?ouvrir=<ancre> :
 * la demande choisie s'ouvre alors directement au bon endroit de sa fiche.
 */
export type AdminTask = {
  id: string
  group: 'debut' | 'demandes' | 'voyage' | 'site'
  title: [string, string]
  steps: [string, string][]
  href: string
  /** Formulaires de la tâche, expliqués champ par champ (admin-forms.ts) */
  forms?: string[]
  /** Réservé au Super admin. */
  superOnly?: boolean
}

/** Ancres de la fiche d'une demande accessibles depuis le guide global (liste des demandes ?ouvrir=…). */
export const OPEN_TARGETS: Record<string, [string, string]> = {
  etape: ['l’étape en cours', 'the current step'],
  statut: ['le statut du dossier', 'the file status'],
  honorer: ['« Honorer la demande »', '“Honour the request”'],
  preparation: ['la préparation du voyage', 'trip preparation'],
  programme: ['le programme personnalisé', 'the custom itinerary'],
  negociation: ['la négociation', 'the negotiation'],
  montant: ['le montant du devis', 'the quote price'],
  devis: ['le devis', 'the quote'],
  paiements: ['les paiements', 'payments'],
  documents: ['les documents', 'documents'],
  journal: ['le journal des échanges', 'the exchange log'],
  notes: ['les notes privées', 'the private notes'],
  emails: ['les e-mails envoyés', 'sent emails'],
  affectation: ['le chauffeur et le véhicule', 'driver and vehicle'],
  'modifier-voyage': ['« Modifier le voyage »', '“Change the trip”'],
  prestation: ['la prestation et l’origine', 'the service and source'],
  'zone-sensible': ['la suppression de la demande', 'deleting the request'],
}

const open = (target: keyof typeof OPEN_TARGETS) => `/admin/demandes?ouvrir=${target}`

export const ADMIN_TASKS: AdminTask[] = [
  { id: 'mot-de-passe', group: 'debut', href: '/admin/mon-compte', forms: ['mot-de-passe'], title: ['1. Changer le mot de passe temporaire', '1. Change the temporary password'], steps: [
    ['« Mon compte » : saisissez le mot de passe reçu par e-mail, puis le vôtre (10 caractères au moins).', '“My account”: enter the password received by email, then your own (at least 10 characters).'],
    ['Ne le partagez avec personne : chaque membre de l’équipe a son propre compte.', 'Do not share it with anyone: each team member has their own account.'],
  ] },
  { id: 'langue', group: 'debut', href: '/admin/guide#langue', title: ['2. Choisir la langue et l’affichage', '2. Choose the language and display'], steps: [
    ['En bas du menu, « Langue, thème, liens » : Français ou English. Les e-mails et documents des clients restent dans leur langue.', 'At the bottom of the menu, “Language, theme, links”: Français or English. Client emails and documents stay in their language.'],
    ['Au même endroit, « Thème » : Clair, Sombre ou Auto.', 'In the same place, “Theme”: Light, Dark or Auto.'],
    ['Ces choix sont gardés sur chaque appareil.', 'These choices are remembered on each device.'],
  ] },
  { id: 'notifications', group: 'debut', href: '/admin/dashboard', title: ['3. Activer les notifications', '3. Turn on notifications'], steps: [
    ['Ouvrez la cloche (en haut du menu ; sur téléphone, en haut de l’écran), puis « Activer les notifications sur cet appareil ».', 'Open the bell (at the top of the menu; on phone, at the top of the screen), then “Enable notifications on this device”.'],
    ['Vous êtes prévenu des nouvelles demandes, des devis à relancer, des acomptes et des documents reçus.', 'You are alerted to new requests, quotes to follow up, deposits and documents received.'],
    ['Sur iPhone : installez d’abord l’Admin sur l’écran d’accueil (étape 4).', 'On iPhone: first install the Admin on the home screen (step 4).'],
  ] },
  { id: 'installer', group: 'debut', href: '/admin/dashboard', title: ['4. Installer l’Admin sur le téléphone', '4. Install the Admin on the phone'], steps: [
    ['En bas du menu, « Langue, thème, liens », puis « Installer sur l’appareil » : l’Admin s’ouvre ensuite en un geste, en plein écran.', 'At the bottom of the menu, “Language, theme, links”, then “Install on the device”: the Admin then opens in one tap, full screen.'],
    ['Sur iPhone ou iPad (Safari) : bouton Partager, puis « Sur l’écran d’accueil ».', 'On iPhone or iPad (Safari): Share button, then “Add to Home Screen”.'],
    ['Sur Android, l’Admin occupe tout l’écran, sans l’heure ni le réseau : glissez depuis le haut pour les revoir. Installée avant le 18/12/2026 ? Désinstallez-la puis réinstallez-la (ou installez l’application 1.1.0 par-dessus).', 'On Android, the Admin fills the whole screen, without the clock or network: swipe down from the top to see them. Installed before 18/12/2026? Uninstall and reinstall it (or install app 1.1.0 over it).'],
  ] },
  { id: 'premiere-demande', group: 'debut', href: '/admin/a-valider', title: ['5. Traiter sa première demande', '5. Handle your first request'], steps: [
    ['Menu « Aujourd’hui », onglet « À valider », puis la demande.', '“Today” menu, “To validate” tab, then the request.'],
    ['Suivez la carte « Étape en cours » en haut de la fiche : elle dit quoi faire, avec un seul bouton.', 'Follow the “Current step” card at the top of the file: it says what to do, with a single button.'],
    ['Besoin d’aide sur une page ou un formulaire : « Afficher le guide », en haut de chaque page.', 'Need help on a page or a form: “Show the guide”, at the top of each page.'],
  ] },
  { id: 'nouvelle-demande', group: 'demandes', href: '/admin/a-valider', title: ['Traiter une nouvelle demande', 'Handle a new request'], steps: [
    ['Ouvrez « À valider » (ou la cloche) et cliquez sur la demande.', 'Open “To validate” (or the bell) and click the request.'],
    ['En haut de la fiche, la carte « Étape en cours » dit quoi faire et propose un seul bouton.', 'At the top of the file, the “Current step” card says what to do with a single button.'],
    ['Les six étapes : préciser la demande, chiffrer, envoyer le devis, accord du client, acompte, voyage et solde.', 'The six steps: clarify, price, send the quote, client agrees, deposit, trip and balance.'],
  ] },
  { id: 'appeler', group: 'demandes', href: open('etape'), title: ['Appeler un client pour préciser sa demande', 'Call a client to clarify a request'], steps: [
    ['Sans circuit ni dates, la carte « Étape en cours » propose « Appeler » (numéro du client) et la langue à parler.', 'Without a tour or dates, the “Current step” card offers “Call” (client number) and the language to speak.'],
    ['Les questions à poser sont listées : seulement ce qui manque.', 'The questions to ask are listed: only what is missing.'],
    ['Pas de réponse : « Message WhatsApp prêt », déjà rédigé dans la langue du client.', 'No answer: “Ready WhatsApp message”, already written in the client’s language.'],
    ['Ensuite : « Noter l’appel au journal », puis « Saisir circuit et dates ».', 'Then: “Log the call”, then “Enter tour and dates”.'],
  ] },
  { id: 'relance', group: 'demandes', href: '/admin/a-valider#av-relances', forms: ['relance'], title: ['Relancer un client sans nouvelles', 'Follow up a client you have not heard from'], steps: [
    ['« À valider », rubrique « À relancer » : le message WhatsApp ou l’e-mail est déjà rédigé.', '“To validate”, “To follow up” section: the WhatsApp message or email is already written.'],
    ['Une fois envoyé, notez-le avec « J’ai relancé ».', 'Once sent, log it with “I followed up”.'],
  ] },
  { id: 'circuit-dates', group: 'demandes', href: open('modifier-voyage'), forms: ['modifier-voyage'], superOnly: true, title: ['Saisir le circuit et les dates', 'Enter the tour and dates'], steps: [
    ['Rubrique 06 Organisation, « Modifier le voyage… ».', 'Section 06 Organisation, “Change the trip…”.'],
    ['Avant l’acceptation du client : gratuit et sans e-mail au client.', 'Before the client accepts: free and no email to the client.'],
  ] },
  { id: 'preparation', group: 'demandes', href: open('preparation'), forms: ['preparation'], title: ['Choisir la durée et l’état des routes', 'Choose the duration and road conditions'], steps: [
    ['Rubrique 02, « Préparation du voyage », « Modifier la préparation ».', 'Section 02, “Trip preparation”, “Edit the preparation”.'],
  ] },
  { id: 'honorer', group: 'demandes', href: open('honorer'), forms: ['honorer'], title: ['Vérifier que la demande est honorée', 'Check the request is honoured'], steps: [
    ['Rubrique 02, bloc « Honorer la demande » : vert = honoré, orange = à faire.', 'Section 02, “Honour the request”: green = done, orange = to do.'],
    ['Saisissez les jours demandés par le client, cochez centres d’intérêt, offre et message, puis « Enregistrer ».', 'Enter the days the client asked for, tick interests, offer and message, then “Save”.'],
  ] },
  { id: 'programme', group: 'demandes', href: open('programme'), forms: ['programme'], title: ['Préparer le programme personnalisé (PDF)', 'Prepare the custom itinerary (PDF)'], steps: [
    ['Rubrique 02, « Programme personnalisé » : reprenez les jours d’un circuit, retouchez-les.', 'Section 02, “Custom itinerary”: take the days of a tour, then adjust them.'],
    ['Cochez « Visible par le client » : il apparaît dans ses documents et part avec l’e-mail du devis.', 'Tick “Visible to the client”: it appears in their documents and goes with the quote email.'],
  ] },
  { id: 'montant', group: 'demandes', href: open('montant'), forms: ['montant', 'negociation'], title: ['Valider le montant du devis', 'Confirm the quote price'], steps: [
    ['Rubrique 02, « Estimation détaillée » : vérifiez les postes (retour à vide et 200 km toujours montrés).', 'Section 02, “Detailed estimate”: check each line (empty return and 200 km always shown).'],
    ['Rubrique 03, « Montant du devis » : « Valider ce montant », ou saisissez-le. Le texte du devis se met à jour tout seul.', 'Section 03, “Quote amount”: “Confirm this amount”, or enter it. The quote text updates itself.'],
    ['Prix négocié ou remise : rubrique 02, « Négociation ».', 'Negotiated price or discount: section 02, “Negotiation”.'],
  ] },
  { id: 'devis', group: 'demandes', href: open('devis'), forms: ['devis'], title: ['Envoyer le devis', 'Send the quote'], steps: [
    ['Rubrique 02, « Devis rédigé » : texte automatique, modifiable.', 'Section 02, “Written quote”: automatic text, editable.'],
    ['« Valider et envoyer le devis au client » : un rappel liste d’abord les points encore ouverts.', '“Validate and send the quote to the client”: a reminder first lists the points still open.'],
  ] },
  { id: 'journal', group: 'demandes', href: open('journal'), forms: ['echange', 'notes'], title: ['Noter un échange (appel, WhatsApp, rencontre)', 'Log an exchange (call, WhatsApp, meeting)'], steps: [
    ['Rubrique 05, « Noter un échange » : canal, sens, résumé.', 'Section 05, “Log an exchange”: channel, direction, summary.'],
    ['Les réponses du client par e-mail arrivent dans la boîte habituelle : résumez-les ici.', 'Client email replies arrive in the usual inbox: summarise them here.'],
  ] },
  { id: 'emails', group: 'demandes', href: open('emails'), title: ['Lire les e-mails envoyés à un client', 'Read the emails sent to a client'], steps: [
    ['Rubrique 05 de la demande, « E-mails envoyés au client » : cliquez pour lire le contenu exact.', 'Section 05 of the request, “Emails sent to the client”: click to read the exact content.'],
    ['Tous les e-mails d’un client : sa fiche client (Clients), en bas de page.', 'All emails of a client: their client file (Clients), at the bottom.'],
  ] },
  { id: 'nouveau-dossier', group: 'demandes', href: '/admin/demandes/nouvelle', forms: ['nouveau-dossier'], title: ['Créer un dossier (WhatsApp, téléphone)', 'Create a file (WhatsApp, phone)'], steps: [
    ['« Nouveau dossier » : saisissez le client et sa demande.', '“New file”: enter the client and the request.'],
  ] },
  { id: 'statut', group: 'demandes', href: open('statut'), forms: ['statut', 'prestation'], title: ['Corriger le statut ou l’origine d’une demande', 'Correct the status or source of a request'], steps: [
    ['Le statut avance presque tout seul : changez-le à la main pour confirmer un voyage, noter une demande perdue ou corriger une erreur (rubrique 01).', 'The status moves on almost by itself: change it by hand to confirm a trip, mark a request as lost or fix a mistake (section 01).'],
    ['Prestation et origine du contact : rubrique 07.', 'Service type and contact source: section 07.'],
  ] },
  { id: 'supprimer', group: 'demandes', href: open('zone-sensible'), forms: ['supprimer-demande'], superOnly: true, title: ['Supprimer une demande', 'Delete a request'], steps: [
    ['Rubrique 07, tout en bas. Seulement pour un doublon ou un message indésirable : un essai se classe « en test », un ancien dossier s’archive.', 'Section 07, at the very bottom. Only for a duplicate or an unwanted message: a trial is marked “as test”, an old file is archived.'],
  ] },
  { id: 'verifier-emails', group: 'demandes', href: '/admin/demandes/verifier-emails', forms: ['courriel'], title: ['Vérifier les adresses e-mail', 'Check email addresses'], steps: [
    ['Contrôle des adresses sans envoyer aucun message.', 'Checks addresses without sending any message.'],
  ] },
  { id: 'paiement', group: 'voyage', href: open('paiements'), forms: ['paiement', 'annuler-paiement'], title: ['Enregistrer un paiement (acompte, solde)', 'Record a payment (deposit, balance)'], steps: [
    ['Rubrique 03, « Paiements et reçus » : nature, montant, date. Le reçu numéroté part au client.', 'Section 03, “Payments and receipts”: type, amount, date. The numbered receipt goes to the client.'],
  ] },
  { id: 'affectation', group: 'voyage', href: open('affectation'), forms: ['affectation'], title: ['Affecter le chauffeur et le véhicule', 'Assign driver and vehicle'], steps: [
    ['Une fois le devis confirmé seulement. Rubrique 06, « Véhicule et chauffeur ».', 'Only once the quote is confirmed. Section 06, “Vehicle and driver”.'],
  ] },
  { id: 'documents', group: 'voyage', href: open('documents'), forms: ['document'], title: ['Ajouter ou consulter un document', 'Add or view a document'], steps: [
    ['Rubrique 04, « Documents » : pièces du client et documents de l’équipe.', 'Section 04, “Documents”: client files and team documents.'],
  ] },
  { id: 'planning', group: 'voyage', href: '/admin/planning', title: ['Voir le planning des voyages', 'See the trip schedule'], steps: [
    ['Les voyages mois par mois, les chevauchements, et « Qui est libre ? » pour des dates données.', 'Trips month by month, overlaps, and “Who is free?” for given dates.'],
  ] },
  { id: 'comptabilite', group: 'voyage', href: '/admin/comptabilite', superOnly: true, title: ['Suivre la comptabilité', 'Follow the accounts'], steps: [
    ['Encaissements, indemnités des chauffeurs ; export CSV.', 'Receipts, driver allowances; CSV export.'],
  ] },
  { id: 'temoignages', group: 'site', href: '/admin/temoignages', forms: ['temoignage'], title: ['Valider un témoignage', 'Approve a testimonial'], steps: [
    ['Menu « Clients et témoignages », onglet « Témoignages » : lisez le texte envoyé depuis My Way.', '“Clients and testimonials” menu, “Testimonials” tab: read the text sent from My Way.'],
    ['« Publier sur le site », « Ne pas publier » ou « Corriger ». Publié, il apparaît aussitôt sur le site.', '“Publish on the site”, “Do not publish” or “Correct”. Once published, it appears on the site right away.'],
  ] },
  { id: 'traductions', group: 'site', href: '/admin/traductions', title: ['Aligner les autres langues d’une page (Sanity)', 'Align the other languages of a page (Sanity)'], steps: [
    ['Menu « Réglages », onglet « Pages à aligner » : les pages modifiées dans une seule langue.', '“Settings” menu, “Pages to align” tab: pages changed in one language only.'],
    ['« Toutes les pages » : la date de publication de chaque langue, un clic ouvre la version dans Studio.', '“All pages”: the publication date of each language; a click opens the version in Studio.'],
    ['« Ouvrir … dans Studio », faites la même modification, puis Publish : la ligne disparaît.', '“Open … in Studio”, make the same change, then Publish: the line disappears.'],
    ['Modification valable pour une seule langue : « Rien à reporter ».', 'Change for one language only: “Nothing to carry over”.'],
  ] },
  { id: 'promotions', group: 'site', href: '/admin/promotions', forms: ['promotion'], superOnly: true, title: ['Régler une promotion', 'Set a promotion'], steps: [
    ['Réduction de 1 à 12 %, tarif spécial facultatif ; le contenu se rédige dans Sanity Studio.', 'Discount from 1 to 12 %, optional special rate; content is written in Sanity Studio.'],
  ] },
  { id: 'paiement-reglages', group: 'site', href: '/admin/paiement', forms: ['acompte'], superOnly: true, title: ['Régler l’acompte et le paiement', 'Set the deposit and payment'], steps: [
    ['Pourcentage d’acompte, Mobile Money, numéro, titulaire, instructions.', 'Deposit percentage, Mobile Money, number, holder, instructions.'],
  ] },
  { id: 'parc', group: 'site', href: '/admin/parc', forms: ['chauffeur', 'vehicule'], title: ['Gérer les chauffeurs et les véhicules', 'Manage drivers and vehicles'], steps: [
    ['Onglets Véhicules et Chauffeurs ; pour le Super admin, aussi Durées et distances et Retours à vide.', 'Vehicles and Drivers tabs; for the Super admin, also Durations and distances and Empty returns.'],
  ] },
  { id: 'tarifs', group: 'site', href: '/admin/parc', forms: ['categorie', 'carburant', 'distance', 'durees', 'retour-vide'], superOnly: true, title: ['Changer un prix, une durée ou une distance', 'Change a price, a duration or a distance'], steps: [
    ['« Parc et chauffeurs » : prix par jour et carburant dans l’onglet Véhicules, puis Durées et distances, et Retours à vide.', '“Fleet and drivers”: price per day and fuel in the Vehicles tab, then Durations and distances, and Empty returns.'],
    ['Le site et les prochains devis suivent. Un montant déjà enregistré dans une demande ne change pas.', 'The site and the next quotes follow. An amount already saved in a request does not change.'],
  ] },
  { id: 'utilisateurs', group: 'site', href: '/admin/utilisateurs', forms: ['utilisateur'], superOnly: true, title: ['Ajouter un utilisateur', 'Add a user'], steps: [
    ['Inviter, changer le rôle, désactiver un compte.', 'Invite, change the role, deactivate an account.'],
  ] },
]

export const TASK_GROUPS: Record<AdminTask['group'], [string, string]> = {
  debut: ['Premiers pas', 'First steps'],
  demandes: ['Demandes et devis', 'Requests and quotes'],
  voyage: ['Paiements et voyages', 'Payments and trips'],
  site: ['Site et réglages', 'Site and settings'],
}

export const pick = (lang: AdminLang, pair: [string, string]) => (lang === 'en' ? pair[1] : pair[0])
