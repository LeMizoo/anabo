import type { AdminLang } from '@/lib/admin-lang-shared'

/**
 * Guide global de l'Admin (/admin/guide) : chaque tâche du quotidien, ses étapes et un lien direct.
 * Une tâche sur une demande précise passe par la liste des demandes avec ?ouvrir=<ancre> :
 * la demande choisie s'ouvre alors directement au bon endroit de sa fiche.
 */
export type AdminTask = {
  id: string
  group: 'demandes' | 'voyage' | 'site'
  title: [string, string]
  steps: [string, string][]
  href: string
  /** Réservé au Super admin. */
  superOnly?: boolean
}

/** Ancres de la fiche d'une demande accessibles depuis le guide global (liste des demandes ?ouvrir=…). */
export const OPEN_TARGETS: Record<string, [string, string]> = {
  etape: ['l’étape en cours', 'the current step'],
  honorer: ['« Honorer la demande »', '“Honour the request”'],
  preparation: ['la préparation du voyage', 'trip preparation'],
  programme: ['le programme personnalisé', 'the custom itinerary'],
  montant: ['le montant du devis', 'the quote price'],
  devis: ['le devis', 'the quote'],
  paiements: ['les paiements', 'payments'],
  documents: ['les documents', 'documents'],
  'rubrique-echanges': ['le journal des échanges', 'the exchange log'],
  emails: ['les e-mails envoyés', 'sent emails'],
  affectation: ['le chauffeur et le véhicule', 'driver and vehicle'],
  'modifier-voyage': ['« Modifier le voyage »', '“Change the trip”'],
}

const open = (target: keyof typeof OPEN_TARGETS) => `/admin/demandes?ouvrir=${target}`

export const ADMIN_TASKS: AdminTask[] = [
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
  { id: 'circuit-dates', group: 'demandes', href: open('modifier-voyage'), superOnly: true, title: ['Saisir le circuit et les dates', 'Enter the tour and dates'], steps: [
    ['Rubrique 06 Organisation, « Modifier le voyage… ».', 'Section 06 Organisation, “Change the trip…”.'],
    ['Avant l’acceptation du client : gratuit et sans e-mail au client.', 'Before the client accepts: free and no email to the client.'],
  ] },
  { id: 'honorer', group: 'demandes', href: open('honorer'), title: ['Vérifier que la demande est honorée', 'Check the request is honoured'], steps: [
    ['Rubrique 02, bloc « Honorer la demande » : vert = honoré, orange = à faire.', 'Section 02, “Honour the request”: green = done, orange = to do.'],
    ['Saisissez les jours demandés par le client, cochez centres d’intérêt, offre et message, puis « Enregistrer ».', 'Enter the days the client asked for, tick interests, offer and message, then “Save”.'],
  ] },
  { id: 'programme', group: 'demandes', href: open('programme'), title: ['Préparer le programme personnalisé (PDF)', 'Prepare the custom itinerary (PDF)'], steps: [
    ['Rubrique 02, « Programme personnalisé » : reprenez les jours d’un circuit, retouchez-les.', 'Section 02, “Custom itinerary”: take the days of a tour, then adjust them.'],
    ['Cochez « Visible par le client » : il apparaît dans ses documents et part avec l’e-mail du devis.', 'Tick “Visible to the client”: it appears in their documents and goes with the quote email.'],
  ] },
  { id: 'montant', group: 'demandes', href: open('montant'), title: ['Valider le montant du devis', 'Confirm the quote price'], steps: [
    ['Rubrique 02, « Estimation détaillée » : vérifiez les postes (retour à vide et 200 km toujours montrés).', 'Section 02, “Detailed estimate”: check each line (empty return and 200 km always shown).'],
    ['Enregistrez le montant : le texte du devis se met à jour tout seul.', 'Save the price: the quote text updates itself.'],
  ] },
  { id: 'devis', group: 'demandes', href: open('devis'), title: ['Envoyer le devis', 'Send the quote'], steps: [
    ['Rubrique 02, « Devis rédigé » : texte automatique, modifiable.', 'Section 02, “Written quote”: automatic text, editable.'],
    ['« Valider et envoyer le devis au client » : un rappel liste d’abord les points encore ouverts.', '“Validate and send the quote to the client”: a reminder first lists the points still open.'],
  ] },
  { id: 'journal', group: 'demandes', href: open('rubrique-echanges'), title: ['Noter un échange (appel, WhatsApp, rencontre)', 'Log an exchange (call, WhatsApp, meeting)'], steps: [
    ['Rubrique 05, « Noter un échange » : canal, sens, résumé.', 'Section 05, “Log an exchange”: channel, direction, summary.'],
    ['Les réponses du client par e-mail arrivent dans la boîte habituelle : résumez-les ici.', 'Client email replies arrive in the usual inbox: summarise them here.'],
  ] },
  { id: 'emails', group: 'demandes', href: open('emails'), title: ['Lire les e-mails envoyés à un client', 'Read the emails sent to a client'], steps: [
    ['Rubrique 05 de la demande, « E-mails envoyés au client » : cliquez pour lire le contenu exact.', 'Section 05 of the request, “Emails sent to the client”: click to read the exact content.'],
    ['Tous les e-mails d’un client : sa fiche client (Clients), en bas de page.', 'All emails of a client: their client file (Clients), at the bottom.'],
  ] },
  { id: 'nouveau-dossier', group: 'demandes', href: '/admin/demandes/nouvelle', title: ['Créer un dossier (WhatsApp, téléphone)', 'Create a file (WhatsApp, phone)'], steps: [
    ['« Nouveau dossier » : saisissez le client et sa demande.', '“New file”: enter the client and the request.'],
  ] },
  { id: 'verifier-emails', group: 'demandes', href: '/admin/demandes/verifier-emails', title: ['Vérifier les adresses e-mail', 'Check email addresses'], steps: [
    ['Contrôle des adresses sans envoyer aucun message.', 'Checks addresses without sending any message.'],
  ] },
  { id: 'paiement', group: 'voyage', href: open('paiements'), title: ['Enregistrer un paiement (acompte, solde)', 'Record a payment (deposit, balance)'], steps: [
    ['Rubrique 03, « Paiements » : montant, moyen, date. Le reçu numéroté part au client.', 'Section 03, “Payments”: amount, method, date. The numbered receipt goes to the client.'],
  ] },
  { id: 'affectation', group: 'voyage', href: open('affectation'), title: ['Affecter le chauffeur et le véhicule', 'Assign driver and vehicle'], steps: [
    ['Une fois le devis confirmé seulement. Rubrique 06, « Véhicule et chauffeur ».', 'Only once the quote is confirmed. Section 06, “Vehicle and driver”.'],
  ] },
  { id: 'documents', group: 'voyage', href: open('documents'), title: ['Ajouter ou consulter un document', 'Add or view a document'], steps: [
    ['Rubrique 04, « Documents » : pièces du client et documents de l’équipe.', 'Section 04, “Documents”: client files and team documents.'],
  ] },
  { id: 'planning', group: 'voyage', href: '/admin/planning', title: ['Voir le planning des voyages', 'See the trip schedule'], steps: [
    ['Les voyages mois par mois, les chevauchements, et « Qui est libre ? » pour des dates données.', 'Trips month by month, overlaps, and “Who is free?” for given dates.'],
  ] },
  { id: 'comptabilite', group: 'voyage', href: '/admin/comptabilite', superOnly: true, title: ['Suivre la comptabilité', 'Follow the accounts'], steps: [
    ['Encaissements, indemnités des chauffeurs ; export CSV.', 'Receipts, driver allowances; CSV export.'],
  ] },
  { id: 'temoignages', group: 'site', href: '/admin/temoignages', title: ['Valider un témoignage', 'Approve a testimonial'], steps: [
    ['« Publier sur le site », « Ne pas publier » ou « Corriger ».', '“Publish on the site”, “Do not publish” or “Correct”.'],
  ] },
  { id: 'promotions', group: 'site', href: '/admin/promotions', superOnly: true, title: ['Régler une promotion', 'Set a promotion'], steps: [
    ['Réduction de 1 à 12 %, tarif spécial facultatif ; le contenu se rédige dans Sanity Studio.', 'Discount from 1 to 12 %, optional special rate; content is written in Sanity Studio.'],
  ] },
  { id: 'paiement-reglages', group: 'site', href: '/admin/paiement', superOnly: true, title: ['Régler l’acompte et le paiement', 'Set the deposit and payment'], steps: [
    ['Pourcentage d’acompte, Mobile Money, numéro, titulaire, instructions.', 'Deposit percentage, Mobile Money, number, holder, instructions.'],
  ] },
  { id: 'parc', group: 'site', href: '/admin/parc', title: ['Gérer les chauffeurs et les véhicules', 'Manage drivers and vehicles'], steps: [
    ['Onglets Véhicules et Chauffeurs ; pour le Super admin, aussi Durées et distances et Retours à vide.', 'Vehicles and Drivers tabs; for the Super admin, also Durations and distances and Empty returns.'],
  ] },
  { id: 'utilisateurs', group: 'site', href: '/admin/utilisateurs', superOnly: true, title: ['Ajouter un utilisateur', 'Add a user'], steps: [
    ['Inviter, changer le rôle, désactiver un compte.', 'Invite, change the role, deactivate an account.'],
  ] },
  { id: 'compte', group: 'site', href: '/admin/mon-compte', title: ['Mot de passe et notifications', 'Password and notifications'], steps: [
    ['« Mon compte » : changer le mot de passe, activer les notifications sur l’appareil.', '“My account”: change the password, turn on notifications on the device.'],
  ] },
  { id: 'langue', group: 'site', href: '/admin/guide#langue', title: ['Changer la langue de l’Admin (FR / EN)', 'Change the Admin language (FR / EN)'], steps: [
    ['En haut du menu, « Langue » : Français ou English, mémorisé sur l’appareil.', 'At the top of the menu, “Language”: Français or English, remembered on the device.'],
    ['Les e-mails et documents des clients restent dans la langue du client.', 'Client emails and documents stay in the client’s language.'],
  ] },
]

export const TASK_GROUPS: Record<AdminTask['group'], [string, string]> = {
  demandes: ['Demandes et devis', 'Requests and quotes'],
  voyage: ['Paiements et voyages', 'Payments and trips'],
  site: ['Site et réglages', 'Site and settings'],
}

export const pick = (lang: AdminLang, pair: [string, string]) => (lang === 'en' ? pair[1] : pair[0])
