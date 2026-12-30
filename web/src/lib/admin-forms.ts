/**
 * Mode d'emploi de chaque formulaire de l'Admin, champ par champ (composant AdminFormHelp).
 * Affiché à deux endroits : dans le « Guide de la page » qui contient le formulaire, et dans le « Guide de l'Admin »
 * (/admin/guide), sous la tâche concernée (champ `forms` de admin-tasks.ts).
 * À mettre à jour À CHAQUE changement d'un formulaire : libellé, champ obligatoire, limite, ce qui est refusé.
 * Les libellés sont ceux de l'écran ; français et anglais côte à côte, sans passer par admin-i18n-en.json.
 */
type Pair = [fr: string, en: string]

export type AdminFormField = {
  label: Pair
  text: Pair
  /** true : obligatoire ; texte : obligatoire dans un cas précis (« l'un des deux ») */
  required?: true | Pair
}

export type AdminForm = {
  id: string
  title: Pair
  /** Pages qui contiennent le formulaire (clés de admin-guides.ts) */
  pages: string[]
  /** Rubrique de la fiche d'une demande (01 à 07) */
  section?: keyof typeof FILE_SECTIONS
  /** Où le trouver : onglet, bouton à toucher */
  where: Pair
  /** Bloc de la page qui contient le formulaire (id HTML) */
  anchor?: string
  /** Un champ du formulaire (sélecteur CSS), quand le formulaire est replié derrière un bouton « Modifier » ou « Ajouter » */
  field?: string
  /** Adresse directe ; inutile pour la fiche d'une demande (on choisit d'abord la demande) */
  href?: string
  superOnly?: boolean
  fields: AdminFormField[]
  /** Ce qui se passe une fois enregistré */
  after: Pair
  /** Ce qui est refusé, et quoi faire */
  refused?: Pair
}

export const FILE_SECTIONS = {
  '00': ['En haut de la fiche', 'At the top of the file'],
  '01': ['01 Vue d’ensemble', '01 Overview'],
  '02': ['02 Voyage et devis', '02 Trip and quote'],
  '03': ['03 Paiements et comptabilité', '03 Payments and accounting'],
  '04': ['04 Documents', '04 Documents'],
  '05': ['05 Échanges et client', '05 Exchanges and client'],
  '06': ['06 Organisation', '06 Organisation'],
  '07': ['07 Informations administratives', '07 Administrative information'],
} satisfies Record<string, Pair>

const FILE = ['demandes-fiche']

export const ADMIN_FORMS: AdminForm[] = [
  // ---------- Nouveau dossier ----------
  {
    id: 'nouveau-dossier', pages: ['demandes-nouvelle'], href: '/admin/demandes/nouvelle',
    title: ['Créer un dossier', 'Create a file'],
    where: ['Page Demandes de devis, bouton « Nouveau dossier ».', 'Quote requests page, “New file” button.'],
    fields: [
      { label: ['Canal', 'Channel'], required: true, text: ['Par où le client vous a contacté : ce choix sert aux statistiques. « Contact direct » : vous l’avez rencontré.', 'How the client reached you: this choice is used for the statistics. “Direct contact”: you met them.'] },
      { label: ['Date du premier contact', 'Date of first contact'], text: ['Vide = maintenant. À remplir si vous saisissez un échange plus ancien.', 'Empty = now. Fill it in when you are entering an older exchange.'] },
      { label: ['Précision', 'Details'], text: ['Qui l’a recommandé, où vous vous êtes rencontrés…', 'Who recommended them, where you met…'] },
      { label: ['Prénom, Nom', 'First name, Name'], required: true, text: ['Comme ils doivent apparaître sur le devis.', 'As they should appear on the quote.'] },
      { label: ['Téléphone / WhatsApp, E-mail', 'Phone / WhatsApp, Email'], required: ['l’un des deux', 'one of the two'], text: ['Le téléphone avec l’indicatif du pays (+33…). L’adresse e-mail est vérifiée : une faute de frappe est signalée.', 'The phone number with the country code (+33…). The email address is checked: a typing mistake is pointed out.'] },
      { label: ['Pays, Langue du client', 'Country, Client language'], text: ['La langue choisie est celle de ses e-mails, de son devis et de ses PDF.', 'The language you pick is used for their emails, quote and PDFs.'] },
      { label: ['Type de prestation, Circuit', 'Service type, Tour'], text: ['Rien de décidé : laissez « Aucun / à définir ».', 'Nothing decided yet: leave “None / to be defined”.'] },
      { label: ['Date de début, Date de fin', 'Start date, End date'], text: ['Laissez vide si le client ne les a pas encore fixées.', 'Leave empty if the client has not set them yet.'] },
      { label: ['Adultes, Enfants, Véhicule', 'Adults, Children, Vehicle'], text: ['Un adulte au moins. Véhicule : « À définir » si vous ne savez pas.', 'At least one adult. Vehicle: “To be defined” if you do not know.'] },
      { label: ['Demande du client / premier échange', 'Client’s request / first exchange'], text: ['Ce qu’il a demandé, avec ses mots. Ce texte ouvre le journal des échanges.', 'What they asked for, in their own words. This text opens the exchange log.'] },
      { label: ['Statut de départ', 'Starting status'], text: ['« Client contacté » si vous avez déjà parlé avec lui, « Nouveau » s’il faut le rappeler.', '“Client contacted” if you have already talked, “New” if they need a call back.'] },
    ],
    after: ['La fiche s’ouvre, prête pour le devis. Aucun e-mail ne part au client.', 'The file opens, ready for the quote. No email goes to the client.'],
    refused: ['Ni téléphone ni e-mail, adresse e-mail qui n’existe pas, date de fin avant la date de début, premier contact dans le futur.', 'Neither phone nor email, an email address that does not exist, an end date before the start date, a first contact in the future.'],
  },

  // ---------- Fiche d'une demande ----------
  {
    id: 'courriel', pages: FILE, section: '00', anchor: 'courriel',
    title: ['Corriger l’adresse e-mail', 'Correct the email address'],
    where: ['Encadré rouge en haut de la fiche. Il apparaît quand un e-mail est refusé, ou après un clic sur « Vérifier l’e-mail ».', 'Red box at the top of the file. It appears when an email is refused, or after a click on “Check the email”.'],
    fields: [
      { label: ['Corriger l’adresse', 'Correct the address'], required: true, text: ['L’adresse complète. Si une correction est déjà proposée, vérifiez-la avec le client.', 'The full address. If a correction is already suggested, check it with the client.'] },
    ],
    after: ['C’est noté au journal et les e-mails automatiques reprennent. Renvoyez ensuite le devis si le client ne l’a pas reçu.', 'It is noted in the log and automatic emails start again. Then resend the quote if the client has not received it.'],
    refused: ['Adresse mal écrite, ou adresse qui ne peut pas recevoir d’e-mails.', 'A badly written address, or one that cannot receive emails.'],
  },
  {
    id: 'statut', pages: FILE, section: '01', anchor: 'statut',
    title: ['Changer le statut', 'Change the status'],
    where: ['Bloc « Statut du dossier ».', '“File status” block.'],
    fields: [
      { label: ['Nouveau statut', 'New status'], required: true, text: ['« Contacté » : vous avez échangé. « Devis envoyé » : le client reçoit son lien et le devis PDF. « Confirmé » : il reçoit la confirmation. « Perdu » : il ne donne pas suite.', '“Contacted”: you have talked. “Quote sent”: the client receives their link and the quote PDF. “Confirmed”: they receive the confirmation. “Lost”: they are not going ahead.'] },
    ],
    after: ['Un message dit si l’e-mail est parti, puis le tableau de bord s’ouvre. « Contacté » se met tout seul au premier échange noté, « Terminé » le lendemain du retour.', 'A message tells you whether the email was sent, then the dashboard opens. “Contacted” is set by itself with the first logged exchange, “Finished” the day after the return.'],
    refused: ['Date de départ déjà passée : changez d’abord les dates, rubrique 06. Client sans e-mail : partagez-lui son lien par WhatsApp.', 'Departure date already passed: change the dates first, section 06. Client without email: share their link on WhatsApp.'],
  },
  {
    id: 'honorer', pages: FILE, section: '02', anchor: 'honorer',
    title: ['Honorer la demande', 'Honour the request'],
    where: ['Bloc « Honorer la demande », toujours ouvert.', '“Honour the request” block, always open.'],
    fields: [
      { label: ['Jours demandés par le client', 'Days requested by the client'], text: ['De 1 à 90. Le nombre est proposé d’après ses dates ou son message : vérifiez-le, puis enregistrez.', 'From 1 to 90. The number is suggested from their dates or message: check it, then save.'] },
      { label: ['Cases « Proposé »', '“Proposed” boxes'], text: ['Cochez les centres d’intérêt, l’offre et le message quand c’est vraiment fait. Les autres points se vérifient tout seuls.', 'Tick interests, offer and message once it is really done. The other points are checked automatically.'] },
    ],
    after: ['Les points honorés passent au vert. S’il en reste, un rappel les liste avant l’envoi du devis.', 'Honoured points turn green. If some are left, a reminder lists them before the quote is sent.'],
  },
  {
    id: 'preparation', pages: FILE, section: '02', anchor: 'preparation', field: '[name=roadCondition]',
    title: ['Durée et état des routes', 'Duration and road conditions'],
    where: ['Bloc « Préparation du voyage », bouton « Modifier la préparation ».', '“Trip preparation” block, “Edit the preparation” button.'],
    fields: [
      { label: ['État des routes', 'Road conditions'], required: true, text: ['Bon, Moyen ou Difficile, selon le circuit et la période.', 'Good, Average or Difficult, depending on the tour and the period.'] },
      { label: ['Durée définitive retenue (en jours)', 'Final chosen duration (in days)'], required: true, text: ['De 1 à 365. La durée indicative du circuit s’affiche pour vous aider ; le choix reste libre.', 'From 1 to 365. The tour’s indicative duration is shown to help you; the choice stays yours.'] },
    ],
    after: ['La saison se calcule d’après la date de départ. La durée sert au montant calculé et au planning.', 'The season is worked out from the departure date. The duration is used for the calculated amount and the schedule.'],
    refused: ['Demande sans date de départ : elle se saisit d’abord en rubrique 06, « Modifier le voyage » (Super admin).', 'Request without a departure date: it is entered first in section 06, “Change the trip” (Super admin).'],
  },
  {
    id: 'programme', pages: FILE, section: '02', anchor: 'programme', field: '[name=title]',
    title: ['Programme personnalisé', 'Custom itinerary'],
    where: ['Bloc « Programme personnalisé », bouton « Préparer le programme ».', '“Custom itinerary” block, “Prepare the itinerary” button.'],
    fields: [
      { label: ['Titre du programme', 'Itinerary title'], text: ['Par exemple « Oiseaux et photo – 14 jours ».', 'For example “Birds and photography – 14 days”.'] },
      { label: ['Mot d’introduction', 'Introduction'], text: ['Quelques lignes pour le client, dans sa langue.', 'A few lines for the client, in their language.'] },
      { label: ['Partir du programme d’un circuit', 'Start from a tour’s itinerary'], text: ['Choisissez un circuit : ses jours s’affichent. « Reprendre ces jours » les ajoute, dans la langue du client. Vous pouvez mélanger plusieurs circuits.', 'Pick a tour: its days are shown. “Take these days” adds them, in the client’s language. You can mix several tours.'] },
      { label: ['Jour 1, Jour 2…', 'Day 1, Day 2…'], text: ['Lieux et texte de chaque jour : retouchez, déplacez, retirez, ou dupliquez pour deux nuits au même endroit. Un compteur compare avec la durée demandée ; les dates suivent toutes seules.', 'Places and text for each day: adjust, move, remove, or duplicate for two nights in the same place. A counter compares with the requested length; dates follow by themselves.'] },
      { label: ['Visible par le client', 'Visible to the client'], text: ['À cocher quand il est prêt : il part avec l’e-mail du devis et reste dans ses documents.', 'Tick it when it is ready: it goes with the quote email and stays in their documents.'] },
    ],
    after: ['Relisez-le avec « Voir le programme PDF » avant de le partager. Le montant affiché est celui de la rubrique 03, toujours détaillé.', 'Read it through with “See the itinerary PDF” before sharing it. The amount shown is the one from section 03, always with its details.'],
  },
  {
    id: 'negociation', pages: FILE, section: '02', anchor: 'negociation', field: '[name=proposedAmount]',
    title: ['Prix négocié ou remise', 'Negotiated price or discount'],
    where: ['Bloc « Négociation », bouton « Saisir une négociation ».', '“Negotiation” block, “Enter a negotiation” button.'],
    fields: [
      { label: ['Prix proposé', 'Proposed price'], text: ['Le prix annoncé au client, en chiffres.', 'The price given to the client, in figures.'] },
      { label: ['Remise accordée', 'Discount granted'], text: ['Dans la même devise, jamais plus que le prix proposé.', 'In the same currency, never more than the proposed price.'] },
      { label: ['Motif de la remise', 'Discount reason'], required: ['s’il y a une remise', 'if there is a discount'], text: ['Client fidèle, groupe de 6, départ en saison verte…', 'Returning client, group of 6, green season departure…'] },
      { label: ['Reporter le prix après remise comme montant total du devis', 'Carry the price after discount over as total quote amount'], text: ['Cochez pour que l’acompte et la comptabilité utilisent ce prix.', 'Tick it so that the deposit and the accounts use this price.'] },
    ],
    after: ['Sans cette case, la négociation est seulement notée : le montant du devis ne change pas.', 'Without this box, the negotiation is only noted: the quote amount does not change.'],
    refused: ['Remise sans prix proposé, sans motif, ou plus grande que le prix.', 'A discount without a proposed price, without a reason, or larger than the price.'],
  },
  {
    id: 'devis', pages: FILE, section: '02', anchor: 'devis', field: '[name=quoteDetails]',
    title: ['Texte du devis', 'Quote text'],
    where: ['Bloc « Devis rédigé », bouton « Modifier le texte du devis ».', '“Written quote” block, “Edit the quote text” button.'],
    fields: [
      { label: ['Texte du devis', 'Quote text'], text: ['Il se rédige tout seul d’après la fiche. Modifiez-le seulement pour ajouter une précision.', 'It writes itself from the file. Edit it only to add a detail.'] },
    ],
    after: ['Votre texte ne se met plus à jour tout seul ; « Reprendre le texte automatique » revient en arrière. Rien ne part avant « Valider et envoyer le devis au client ».', 'Your text no longer updates by itself; “Use the automatic text again” goes back. Nothing is sent before “Validate and send the quote to the client”.'],
    refused: ['Le devis ne part pas sans montant : validez-le d’abord, rubrique 03.', 'The quote is not sent without an amount: confirm it first, section 03.'],
  },
  {
    id: 'montant', pages: FILE, section: '03', anchor: 'montant', field: '[name=vehicleAmount]',
    title: ['Montant du devis', 'Quote amount'],
    where: ['Bloc « Montant du devis ». Le plus simple : « Valider ce montant », calculé par la plateforme. Sinon « Saisir le montant ».', '“Quote amount” block. The easiest way: “Confirm this amount”, worked out by the platform. Otherwise “Enter the amount”.'],
    fields: [
      { label: ['Location véhicule, Indemnité chauffeur, Carburant, Autres frais', 'Vehicle rental, Driver allowance, Fuel, Other costs'], text: ['Des nombres entiers, sans centimes. Le total est leur somme. Autres frais : bac, extras…', 'Whole numbers, no cents. The total is their sum. Other costs: ferry, extras…'] },
      { label: ['Devise', 'Currency'], text: ['La même pour tous les montants.', 'The same for all amounts.'] },
      { label: ['Montant total du devis', 'Total quote amount'], text: ['Sous « Saisir seulement un total, sans ventilation » : utilisé seulement si les quatre cases du dessus sont vides.', 'Under “Enter only a total, without breakdown”: used only if the four boxes above are empty.'] },
    ],
    after: ['Le texte du devis, l’acompte, les PDF et la comptabilité suivent ce montant.', 'The quote text, the deposit, the PDFs and the accounts follow this amount.'],
  },
  {
    id: 'paiement', pages: FILE, section: '03', anchor: 'paiements', field: '[name=amount]',
    title: ['Enregistrer un paiement', 'Record a payment'],
    where: ['Bloc « Paiements et reçus », bouton « Enregistrer un paiement ».', '“Payments and receipts” block, “Record a payment” button.'],
    fields: [
      { label: ['Nature', 'Type'], text: ['Acompte, Solde ou Autre paiement : proposée d’après ce qui reste à payer.', 'Deposit, Balance or Other payment: suggested from what is left to pay.'] },
      { label: ['Montant', 'Amount'], required: true, text: ['Dans la devise du devis, en chiffres.', 'In the quote’s currency, in figures.'] },
      { label: ['Date du paiement', 'Payment date'], text: ['Le jour où l’argent est arrivé, jamais dans le futur.', 'The day the money arrived, never in the future.'] },
      { label: ['Référence Mobile Money', 'Mobile Money reference'], text: ['Le numéro de la transaction, pour la retrouver facilement.', 'The transaction number, to find it easily.'] },
      { label: ['Montant encaissé, si autre devise', 'Amount received, if another currency'], text: ['Par exemple la somme reçue en ariary pour un devis en euros.', 'For example the sum received in ariary for a quote in euros.'] },
      { label: ['Note (imprimée sur le reçu)', 'Note (printed on the receipt)'], text: ['Le client la lira.', 'The client will read it.'] },
      { label: ['Envoyer le reçu PDF au client par e-mail', 'Send the PDF receipt to the client by email'], text: ['Déjà cochée si le client a une adresse.', 'Already ticked if the client has an address.'] },
    ],
    after: ['Un reçu numéroté est créé. « Acompte reçu » et « Solde reçu » se cochent tout seuls quand le compte y est.', 'A numbered receipt is created. “Deposit received” and “Balance received” are ticked by themselves once the sum is reached.'],
    refused: ['Montant vide ou avec des lettres, date dans le futur.', 'An empty amount or one with letters, a date in the future.'],
  },
  {
    id: 'annuler-paiement', pages: FILE, section: '03', anchor: 'paiements', superOnly: true,
    title: ['Annuler un paiement', 'Cancel a payment'],
    where: ['Bloc « Paiements et reçus », lien « Annuler » à droite du paiement.', '“Payments and receipts” block, “Cancel” link to the right of the payment.'],
    fields: [
      { label: ['Motif', 'Reason'], required: true, text: ['Erreur de saisie, doublon… (3 caractères au moins).', 'Typing mistake, duplicate… (at least 3 characters).'] },
    ],
    after: ['Le paiement reste visible, barré, avec son motif. « Acompte reçu » et « Solde reçu » ne se décochent pas : vérifiez-les dans « Marquage manuel ».', 'The payment stays visible, crossed out, with its reason. “Deposit received” and “Balance received” are not unticked: check them in “Manual marking”.'],
  },
  {
    id: 'document', pages: FILE, section: '04', anchor: 'documents', field: '[name=file]',
    title: ['Ajouter un document', 'Add a document'],
    where: ['Bouton « Ajouter un document ».', '“Add a document” button.'],
    fields: [
      { label: ['Fichier', 'File'], required: true, text: ['PDF, JPG, PNG, WEBP ou HEIC, 8 Mo au plus.', 'PDF, JPG, PNG, WEBP or HEIC, 8 MB at most.'] },
      { label: ['Nature, Note', 'Type, Note'], text: ['Facture, passeport, billet d’avion… La note aide à s’y retrouver.', 'Invoice, passport, flight ticket… The note helps you find your way.'] },
      { label: ['Visible par le client sur sa page de suivi', 'Visible to the client on their tracking page'], text: ['Cochez seulement si le client doit le voir. Cela se change ensuite en un clic.', 'Tick it only if the client should see it. It can be changed later in one click.'] },
    ],
    after: ['Le fichier est rangé dans un dossier privé : sans la case, seule l’équipe le voit.', 'The file is kept in a private folder: without the box, only the team sees it.'],
    refused: ['Fichier trop lourd, ou d’un autre type.', 'A file that is too large, or of another type.'],
  },
  {
    id: 'echange', pages: FILE, section: '05', anchor: 'journal', field: '[name=summary]',
    title: ['Noter un échange', 'Log an exchange'],
    where: ['Bloc « Journal des échanges », bouton « Noter un échange ».', '“Exchange log” block, “Log an exchange” button.'],
    fields: [
      { label: ['Canal', 'Channel'], text: ['WhatsApp, Téléphone, E-mail, Rencontre ou Autre.', 'WhatsApp, Phone, Email, Meeting or Other.'] },
      { label: ['Date et heure', 'Date and time'], text: ['Vide = maintenant. Heure de Madagascar, jamais dans le futur.', 'Empty = now. Madagascar time, never in the future.'] },
      { label: ['Sens de l’échange', 'Direction of the exchange'], text: ['Qui a contacté l’autre : le client, ou vous.', 'Who contacted the other: the client, or you.'] },
      { label: ['Résumé', 'Summary'], required: true, text: ['L’essentiel en deux ou trois phrases : sa demande, votre réponse, la suite prévue.', 'The essentials in two or three sentences: their request, your answer, what comes next.'] },
    ],
    after: ['Aucun e-mail ne part. Une demande « Nouveau » passe toute seule en « Contacté ».', 'No email is sent. A “New” request moves to “Contacted” by itself.'],
  },
  {
    id: 'notes', pages: FILE, section: '05', anchor: 'notes', field: '[name=adminNotes]',
    title: ['Notes privées', 'Private notes'],
    where: ['Bloc « Notes privées », bouton « Ajouter une note ».', '“Private notes” block, “Add a note” button.'],
    fields: [
      { label: ['Notes privées', 'Private notes'], text: ['Ce que l’équipe doit savoir. Le client ne les voit jamais.', 'What the team needs to know. The client never sees them.'] },
    ],
    after: ['Pour un appel ou un message, préférez « Noter un échange » : il garde la date.', 'For a call or a message, prefer “Log an exchange”: it keeps the date.'],
  },
  {
    id: 'affectation', pages: FILE, section: '06', anchor: 'affectation', field: 'select[name=driverId]',
    title: ['Véhicule et chauffeur', 'Vehicle and driver'],
    where: ['Bloc « Véhicule et chauffeur ». Le plus rapide : un bouton vert affecte en un clic un véhicule libre et son chauffeur.', '“Vehicle and driver” block. The fastest way: a green button assigns a free vehicle and its driver in one click.'],
    fields: [
      { label: ['Véhicule de la flotte', 'Fleet vehicle'], text: ['« ✓ Libre » ou « ✗ Occupé » aux dates du voyage, retour à vide compris.', '“✓ Free” or “✗ Busy” on the trip dates, empty return included.'] },
      { label: ['Chauffeur', 'Driver'], text: ['Laissez « Chauffeur titulaire du véhicule choisi », ou prenez un renfort.', 'Leave “Regular driver of the chosen vehicle”, or pick a backup.'] },
    ],
    after: ['À faire une fois le devis confirmé. Vous pouvez changer à tout moment.', 'To do once the quote is confirmed. You can change it at any time.'],
  },
  {
    id: 'modifier-voyage', pages: FILE, section: '06', anchor: 'modifier-voyage', field: '[name=reason]', superOnly: true,
    title: ['Modifier le voyage', 'Change the trip'],
    where: ['Bloc « Modifier le voyage », bouton « Modifier le voyage… ».', '“Change the trip” block, “Change the trip…” button.'],
    fields: [
      { label: ['Circuit', 'Tour'], text: ['Laissez « Inchangé » si seules les dates ou le montant changent.', 'Leave “Unchanged” if only the dates or the amount change.'] },
      { label: ['Départ, Retour', 'Departure, Return'], text: ['Le retour ne peut pas être avant le départ.', 'The return cannot be before the departure.'] },
      { label: ['Montant total', 'Total amount'], text: ['Un nombre entier, dans la devise du devis.', 'A whole number, in the quote’s currency.'] },
      { label: ['Motif (visible par le client)', 'Reason (visible to the client)'], required: true, text: ['10 caractères au moins. Écrivez-le pour lui, simplement.', 'At least 10 characters. Write it for them, in simple words.'] },
      { label: ['Case à cocher (force majeure ou accord commun)', 'Box to tick (force majeure or mutual agreement)'], required: ['si elle s’affiche', 'if shown'], text: ['Elle apparaît une fois le devis accepté par le client.', 'It appears once the client has accepted the quote.'] },
    ],
    after: ['Avant l’accord du client : c’est changé tout de suite, sans e-mail ; renvoyez le devis s’il était déjà parti. Après son accord : il reçoit un e-mail et accepte depuis son lien.', 'Before the client agrees: it changes right away, without an email; resend the quote if it had already been sent. After they have agreed: they receive an email and accept from their link.'],
    refused: ['Aucun changement, retour avant le départ, motif trop court.', 'No change, a return before the departure, a reason that is too short.'],
  },
  {
    id: 'prestation', pages: FILE, section: '07', anchor: 'prestation', field: '[name=serviceType]',
    title: ['Prestation et origine', 'Service and source'],
    where: ['Bloc « Prestation et origine », bouton « Modifier ».', '“Service and source” block, “Edit” button.'],
    fields: [
      { label: ['Type de prestation', 'Service type'], text: ['Circuit, sur mesure, location avec chauffeur, transfert ou autre.', 'Tour, tailor-made, rental with driver, transfer or other.'] },
      { label: ['Origine du contact', 'Contact source'], text: ['Par où le client est arrivé.', 'How the client came to you.'] },
      { label: ['Précision', 'Details'], text: ['Qui l’a recommandé, quel salon…', 'Who recommended them, which fair…'] },
    ],
    after: ['Les graphiques du tableau de bord utilisent ces deux choix.', 'The dashboard charts use these two choices.'],
  },
  {
    id: 'supprimer-demande', pages: FILE, section: '07', anchor: 'zone-sensible', superOnly: true,
    title: ['Supprimer la demande', 'Delete the request'],
    where: ['Tout en bas, « Zone sensible », « Supprimer cette demande… ».', 'At the very bottom, “Sensitive area”, “Delete this request…”.'],
    fields: [
      { label: ['Référence à confirmer', 'Reference to confirm'], required: true, text: ['Retapez la référence AR-… affichée juste au-dessus.', 'Type again the AR-… reference shown just above.'] },
    ],
    after: ['C’est définitif : la demande et son historique disparaissent. Pour un essai, préférez « Classer en test » ; pour un ancien dossier, « Archiver ».', 'It is permanent: the request and its history disappear. For a trial, prefer “Mark as test”; for an old file, “Archive”.'],
  },

  // ---------- À valider ----------
  {
    id: 'relance', pages: ['a-valider'], anchor: 'av-relances', href: '/admin/a-valider#av-relances',
    title: ['Noter une relance', 'Log a follow-up'],
    where: ['Rubrique « À relancer : sans date ni montant » (elle s’affiche seulement s’il y a quelqu’un à relancer).', '“To follow up: no date or amount” section (shown only when someone needs a follow-up).'],
    fields: [
      { label: ['Canal de la relance', 'Follow-up channel'], text: ['Écrivez ou appelez d’abord, puis choisissez WhatsApp, E-mail ou Téléphone et touchez « J’ai relancé ».', 'Write or call first, then choose WhatsApp, Email or Phone and press “I followed up”.'] },
    ],
    after: ['C’est noté au journal, et les 30 jours avant « Perdu » repartent de zéro. Une demande « Nouveau » passe en « Contacté ».', 'It is noted in the log, and the 30 days before “Lost” start again. A “New” request moves to “Contacted”.'],
  },

  // ---------- Parc et chauffeurs ----------
  {
    id: 'categorie', pages: ['parc'], anchor: 'ajouter-categorie', href: '/admin/parc#ajouter-categorie', superOnly: true,
    title: ['Catégorie de véhicule et prix par jour', 'Vehicle category and price per day'],
    where: ['Onglet Véhicules : une ligne par catégorie, et « Ajouter une catégorie de véhicule » en bas.', 'Vehicles tab: one line per category, and “Add a vehicle category” at the bottom.'],
    fields: [
      { label: ['Code interne', 'Internal code'], required: true, text: ['Court, en minuscules, sans espace ni accent (ex. 4x4).', 'Short, lower case, no space or accent (e.g. 4x4).'] },
      { label: ['Catégorie', 'Category'], required: true, text: ['Le nom que les clients voient.', 'The name clients see.'] },
      { label: ['Nombre de places', 'Number of seats'], required: true, text: ['Les places pour les voyageurs : le nombre de véhicules d’un devis en dépend.', 'Seats for travellers: the number of vehicles in a quote depends on it.'] },
      { label: ['Véhicules dans la flotte', 'Vehicles in the fleet'], required: true, text: ['Combien vous en avez. Augmentez ce nombre pour ajouter un véhicule : un bloc à remplir apparaît.', 'How many you have. Increase this number to add a vehicle: a block to fill in appears.'] },
      { label: ['Prix par jour, Devise', 'Price per day, Currency'], required: true, text: ['La location seule, en nombre entier. L’indemnité du chauffeur (30 €) et le carburant s’ajoutent tout seuls.', 'The rental only, a whole number. The driver allowance (€30) and the fuel are added by themselves.'] },
      { label: ['Tarif indicatif', 'Indicative rate'], text: ['Cochez si le prix reste à confirmer : l’e-mail de chaque demande vous le rappelle.', 'Tick it if the price is still to be confirmed: the email of each request reminds you.'] },
      { label: ['Actif', 'Active'], text: ['Décoché : la catégorie n’est plus proposée aux clients.', 'Unticked: the category is no longer offered to clients.'] },
    ],
    after: ['Le site et les prochains calculs utilisent ce prix. Un montant déjà enregistré dans une demande ne change pas.', 'The site and the next calculations use this price. An amount already saved in a request does not change.'],
    refused: ['Code avec des espaces ou des accents, prix à virgule, nom déjà porté par une autre catégorie active, ou moins de véhicules que ceux déjà enregistrés et actifs.', 'A code with spaces or accents, a price with decimals, a name already used by another active category, or fewer vehicles than those already saved and active.'],
  },
  {
    id: 'vehicule', pages: ['parc'], anchor: 'categories', href: '/admin/parc#categories', superOnly: true,
    title: ['Véhicule de la flotte', 'Fleet vehicle'],
    where: ['Onglet Véhicules, sous la catégorie : « Véhicules de cette catégorie ». Un bloc orange « à renseigner » attend un véhicule.', 'Vehicles tab, under the category: “Vehicles in this category”. An orange “to fill in” block is waiting for a vehicle.'],
    fields: [
      { label: ['Immatriculation', 'Registration'], required: true, text: ['Une seule fois dans la flotte. Les majuscules se mettent toutes seules.', 'Only once in the fleet. Capital letters are set by themselves.'] },
      { label: ['Chauffeur titulaire', 'Regular driver'], text: ['Il est affecté tout seul quand vous choisissez ce véhicule pour un voyage.', 'Assigned by itself when you choose this vehicle for a trip.'] },
      { label: ['Surnom, Notes', 'Nickname, Notes'], text: ['Pour l’équipe : « Le blanc », entretien, assurance…', 'For the team: “The white one”, maintenance, insurance…'] },
    ],
    after: ['Vendu ou en longue panne : « Désactiver ». « Supprimer » n’est possible que s’il n’a jamais servi.', 'Sold or off the road for long: “Deactivate”. “Delete” is possible only if it was never used.'],
    refused: ['Immatriculation vide ou déjà enregistrée.', 'A registration that is empty or already saved.'],
  },
  {
    id: 'chauffeur', pages: ['parc', 'parc-admin'], anchor: 'ajouter-chauffeur', href: '/admin/parc?onglet=chauffeurs&new=1#ajouter-chauffeur',
    title: ['Chauffeur', 'Driver'],
    where: ['Onglet Chauffeurs : « + Ajouter un chauffeur », ou « Modifier » sous son nom.', 'Drivers tab: “+ Add a driver”, or “Edit” under their name.'],
    fields: [
      { label: ['Nom complet', 'Full name'], required: true, text: ['Comme l’équipe et les clients doivent le lire.', 'As the team and the clients should read it.'] },
      { label: ['Téléphone / WhatsApp, E-mail', 'Phone / WhatsApp, E-mail'], text: ['Le téléphone s’affiche à côté de son nom dans la fiche du voyage.', 'The phone number is shown next to their name in the trip file.'] },
      { label: ['Langues parlées, N° de permis', 'Languages spoken, Licence no.'], text: ['Les langues aident à choisir le bon chauffeur pour le client.', 'Languages help you choose the right driver for the client.'] },
      { label: ['Véhicule fourni, Places passagers', 'Vehicle provided, Passenger seats'], text: ['À remplir seulement s’il vient avec son propre véhicule (1 à 60 places).', 'Fill in only if they come with their own vehicle (1 to 60 seats).'] },
      { label: ['Renfort temporaire', 'Temporary backup'], text: ['Cochez pour une personne appelée pendant les périodes chargées.', 'Tick it for someone called in during busy periods.'] },
      { label: ['Notes internes', 'Internal notes'], text: ['Réservées à l’équipe.', 'For the team only.'] },
    ],
    after: ['Chaque chauffeur actif compte pour un véhicule disponible dans le planning.', 'Each active driver counts as one available vehicle in the schedule.'],
    refused: ['Nom vide ou adresse e-mail mal écrite.', 'An empty name or a badly written email address.'],
  },
  {
    id: 'carburant', pages: ['parc'], anchor: 'carburant', href: '/admin/parc#carburant', superOnly: true,
    title: ['Carburant', 'Fuel'],
    where: ['Onglet Véhicules, bloc jaune « Carburant (compris dans le prix) ».', 'Vehicles tab, yellow “Fuel (included in the price)” block.'],
    fields: [
      { label: ['Prix du litre (MGA)', 'Price per litre (MGA)'], required: true, text: ['Le prix à la pompe, en ariary, sans virgule.', 'The pump price, in ariary, without decimals.'] },
      { label: ['Consommation moyenne (L/100 km)', 'Average consumption (L/100 km)'], required: true, text: ['Par exemple 16. Deux chiffres après la virgule au plus.', 'For example 16. Two decimals at most.'] },
      { label: ['Taux fixe : 1 € = … Ar', 'Fixed rate: €1 = … Ar'], text: ['À ne pas oublier : vide, le carburant n’est pas ajouté aux devis en euros.', 'Do not forget it: if empty, fuel is not added to quotes in euros.'] },
    ],
    after: ['Les prochains calculs l’utilisent. Un montant déjà enregistré dans une demande ne change pas.', 'The next calculations use it. An amount already saved in a request does not change.'],
  },
  {
    id: 'distance', pages: ['parc'], anchor: 'distance', href: '/admin/parc?onglet=durees#distance', superOnly: true,
    title: ['Distance d’un circuit', 'Distance of a tour'],
    where: ['Onglet Durées et distances : choisissez le circuit, puis « Distance du circuit ».', 'Durations and distances tab: choose the tour, then “Tour distance”.'],
    fields: [
      { label: ['Nouvelle distance (km)', 'New distance (km)'], required: true, text: ['Les kilomètres faits avec les voyageurs. Sans le retour à vide ni les 200 km de visites : ils s’ajoutent tout seuls.', 'The kilometres driven with the travellers. Without the empty return or the 200 km of visits: they are added by themselves.'] },
      { label: ['Mettre aussi à jour les chiffres écrits (FR, EN, IT)', 'Also update the written figures (FR, EN, IT)'], text: ['Laissez coché pour que les textes du circuit affichent la même distance.', 'Leave it ticked so that the tour’s texts show the same distance.'] },
    ],
    after: ['Le site et les devis l’utilisent en moins d’une minute.', 'The site and the quotes use it in less than a minute.'],
  },
  {
    id: 'durees', pages: ['parc'], anchor: 'durees', href: '/admin/parc?onglet=durees#durees', superOnly: true,
    title: ['Durées d’un circuit', 'Durations of a tour'],
    where: ['Onglet Durées et distances : choisissez le circuit, sous la distance.', 'Durations and distances tab: choose the tour, below the distance.'],
    fields: [
      { label: ['Minimum et Maximum (jours)', 'Minimum and Maximum (days)'], text: ['Même durée toute l’année ? Remplissez le raccourci en haut, puis « Appliquer partout ».', 'Same duration all year round? Fill in the shortcut at the top, then “Apply everywhere”.'] },
      { label: ['Par saison et par état des routes', 'By season and road conditions'], text: ['Remplissez les deux cases, ou aucune. Les deux vides : la durée est retirée pour ce cas.', 'Fill in both boxes, or neither. Both empty: the duration is removed for that case.'] },
    ],
    after: ['Les estimations du site et la préparation du voyage utilisent ces durées. La durée finale se choisit dans chaque demande.', 'The site’s estimates and the trip preparation use these durations. The final duration is chosen in each request.'],
    refused: ['Une seule des deux cases remplie, ou un maximum plus petit que le minimum.', 'Only one of the two boxes filled in, or a maximum smaller than the minimum.'],
  },
  {
    id: 'retour-vide', pages: ['parc'], anchor: 'retours-a-vide', href: '/admin/parc?onglet=retours#retours-a-vide', superOnly: true,
    title: ['Retour à vide', 'Empty return'],
    where: ['Onglet Retours à vide, « + Ajouter une fin de voyage » (ou touchez une ligne pour la modifier).', 'Empty returns tab, “+ Add a trip end” (or press a line to edit it).'],
    fields: [
      { label: ['1. Où se termine le voyage ?', '1. Where does the trip end?'], required: true, text: ['La ville, par exemple Tuléar.', 'The town, for example Tuléar.'] },
      { label: ['2. Combien de jours pour rentrer à Antananarivo ?', '2. How many days to get back to Antananarivo?'], required: true, text: ['De 0 à 60. Le véhicule et le chauffeur sont comptés ces jours-là aussi.', 'From 0 to 60. The vehicle and the driver are counted on those days too.'] },
      { label: ['3. Combien de km par la route ?', '3. How many km by road?'], text: ['Pour le carburant du retour. Vide : il sera à préciser dans le devis.', 'For the fuel of the return. Empty: it will have to be specified in the quote.'] },
      { label: ['4. Quels circuits se terminent là ?', '4. Which tours end there?'], required: ['un au moins, ou une région', 'at least one, or a region'], text: ['Pour un voyage sur mesure, cochez aussi la région.', 'For a tailor-made trip, tick the region too.'] },
      { label: ['Utilisée dans les devis', 'Used in quotes'], text: ['Décochez pour la mettre en pause sans la supprimer.', 'Untick to pause it without deleting it.'] },
      { label: ['Options avancées', 'Advanced options'], text: ['Retour en bateau, mots-clés : rarement utiles.', 'Return by boat, keywords: rarely needed.'] },
    ],
    after: ['Les prochains devis en tiennent compte. Si deux règles correspondent, la plus longue s’applique. Un circuit qui se termine à Antananarivo n’a besoin de rien.', 'The next quotes take it into account. If two rules match, the longest one applies. A tour that ends in Antananarivo needs nothing.'],
  },

  // ---------- Témoignages ----------
  {
    id: 'temoignage', pages: ['temoignages'], href: '/admin/temoignages',
    title: ['Corriger un témoignage', 'Correct a testimonial'],
    where: ['Sous le témoignage : « Corriger (orthographe, nom affiché, pays, note) ».', 'Under the testimonial: “Correct (spelling, display name, country, rating)”.'],
    fields: [
      { label: ['Nom affiché', 'Display name'], required: true, text: ['2 à 60 caractères. Souvent le prénom et une initiale.', '2 to 60 characters. Often the first name and an initial.'] },
      { label: ['Pays, Note', 'Country, Rating'], text: ['La note va de 1 à 5.', 'The rating goes from 1 to 5.'] },
      { label: ['Texte', 'Text'], required: true, text: ['30 à 2 000 caractères. Corrigez seulement l’orthographe : ce sont les mots du client.', '30 to 2,000 characters. Correct the spelling only: these are the client’s words.'] },
    ],
    after: ['Si le témoignage est déjà publié, la correction se voit tout de suite sur le site.', 'If the testimonial is already published, the correction shows on the site right away.'],
  },

  // ---------- Réglages ----------
  {
    id: 'promotion', pages: ['promotions'], href: '/admin/promotions', superOnly: true,
    title: ['Régler une promotion', 'Set a promotion'],
    where: ['Sur la carte de la promotion. Son contenu et ses dates se créent d’abord dans Sanity Studio.', 'On the promotion’s card. Its content and dates are first created in Sanity Studio.'],
    fields: [
      { label: ['Réduction (%)', 'Discount (%)'], required: true, text: ['Un nombre entier de 1 à 12. Sur la location et l’indemnité du chauffeur, jamais sur le carburant.', 'A whole number from 1 to 12. On the rental and the driver allowance, never on the fuel.'] },
      { label: ['Active sur le site', 'Active on the site'], text: ['Cochez pour la montrer pendant ses dates.', 'Tick it to show it during its dates.'] },
      { label: ['Tarifs promotionnels par jour', 'Promotional daily rates'], text: ['Facultatif : remplace le prix du véhicule, toujours en dessous du prix normal.', 'Optional: replaces the vehicle price, always below the normal price.'] },
      { label: ['Afficher « Tarif spécial dès X € » sur le site', 'Show “Special rate from X €” on the site'], text: ['Cochez pour annoncer ce prix aux visiteurs.', 'Tick it to announce this price to visitors.'] },
    ],
    after: ['Une fois enregistré, l’aperçu montre le prix obtenu pour chaque circuit.', 'Once saved, the preview shows the resulting price for each tour.'],
  },
  {
    id: 'acompte', pages: ['paiement'], href: '/admin/paiement', superOnly: true,
    title: ['Paiement et acompte', 'Payment and deposit'],
    where: ['Le formulaire en haut de la page.', 'The form at the top of the page.'],
    fields: [
      { label: ['Moyen de paiement', 'Payment method'], required: true, text: ['Mobile Money, avec le nom de l’opérateur.', 'Mobile Money, with the operator’s name.'] },
      { label: ['Numéro', 'Number'], required: true, text: ['Celui où les clients envoient l’argent : relisez-le deux fois.', 'The one clients send the money to: read it twice.'] },
      { label: ['Titulaire du compte', 'Account holder'], text: ['Le nom enregistré sur le compte : le client vérifie qu’il paie la bonne personne.', 'The name registered on the account: the client checks they are paying the right person.'] },
      { label: ['Acompte (% du total du devis)', 'Deposit (% of the quote total)'], required: true, text: ['Un nombre entier de 0 à 100.', 'A whole number from 0 to 100.'] },
      { label: ['Instructions complémentaires', 'Additional instructions'], text: ['Tous les clients les lisent telles quelles, quelle que soit leur langue.', 'Every client reads them as written, whatever their language.'] },
    ],
    after: ['Vérifiez le résultat dans « Aperçu côté client », juste en dessous.', 'Check the result in “Client-side preview”, just below.'],
    refused: ['Numéro avec des lettres, pourcentage à virgule.', 'A number with letters, a percentage with decimals.'],
  },
  {
    id: 'utilisateur', pages: ['utilisateurs'], href: '/admin/utilisateurs', superOnly: true,
    title: ['Inviter ou modifier un utilisateur', 'Invite or edit a user'],
    where: ['« Inviter un utilisateur », ou « Modifier » sur sa ligne.', '“Invite a user”, or “Edit” on their line.'],
    fields: [
      { label: ['Nom complet', 'Full name'], required: true, text: ['Il signe ses notes et ses échanges dans les fiches.', 'It signs their notes and exchanges in the files.'] },
      { label: ['Email', 'Email'], required: true, text: ['Une adresse que la personne consulte : son mot de passe temporaire y est envoyé.', 'An address the person reads: their temporary password is sent there.'] },
      { label: ['Rôle', 'Role'], text: ['Administrateur : demandes, clients, témoignages, planning et chauffeurs. Super-administrateur : tout, y compris les prix et les comptes. Chauffeur : ses voyages seulement.', 'Administrator: requests, clients, testimonials, schedule and drivers. Super-administrator: everything, including prices and accounts. Driver: their own trips only.'] },
      { label: ['Fiche chauffeur liée', 'Linked driver file'], required: ['rôle Chauffeur', 'Driver role'], text: ['Sans elle, le chauffeur ne voit aucun voyage.', 'Without it, the driver sees no trips.'] },
    ],
    after: ['À la création, le mot de passe temporaire s’affiche aussi à l’écran : transmettez-le si l’e-mail n’est pas parti.', 'When the account is created, the temporary password is also shown on screen: pass it on if the email was not sent.'],
    refused: ['Adresse déjà utilisée par un autre compte. Vous ne pouvez pas changer votre propre rôle.', 'An address already used by another account. You cannot change your own role.'],
  },
  {
    id: 'mot-de-passe', pages: ['mon-compte'], href: '/admin/mon-compte',
    title: ['Changer votre mot de passe', 'Change your password'],
    where: ['Le formulaire de la page Mon compte.', 'The form on the My account page.'],
    fields: [
      { label: ['Mot de passe actuel', 'Current password'], required: true, text: ['La première fois : le mot de passe temporaire reçu par e-mail.', 'The first time: the temporary password received by email.'] },
      { label: ['Nouveau mot de passe', 'New password'], required: true, text: ['10 caractères au moins. Une petite phrase se retient bien.', 'At least 10 characters. A short sentence is easy to remember.'] },
      { label: ['Confirmer le nouveau mot de passe', 'Confirm the new password'], required: true, text: ['Le même, une deuxième fois.', 'The same one, a second time.'] },
    ],
    after: ['Il sert dès votre prochaine connexion.', 'It is used from your next login.'],
    refused: ['Mot de passe actuel incorrect, ou les deux nouveaux différents.', 'A wrong current password, or two different new ones.'],
  },
]

const allowed = (form: AdminForm, role: string) => !form.superOnly || role === 'SUPER_ADMIN'

/** Formulaires d'une page de l'Admin, visibles pour ce rôle. */
export const formsForPage = (guideKey: string, role: string) => ADMIN_FORMS.filter((form) => form.pages.includes(guideKey) && allowed(form, role))

/** Formulaires rattachés à une tâche du Guide de l'Admin. */
export const formsByIds = (ids: string[], role: string) => ids.flatMap((id) => ADMIN_FORMS.filter((form) => form.id === id && allowed(form, role)))

/** Adresse du formulaire depuis une autre page ; pour la fiche d'une demande, on choisit d'abord la demande. */
export const formHref = (form: AdminForm) => form.href ?? `/admin/demandes?ouvrir=${form.anchor}`

/** Tout le texte d'un formulaire, dans les deux langues (recherche du Guide de l'Admin). */
export const formSearchText = (form: AdminForm) =>
  [form.title, form.where, form.after, form.refused, ...form.fields.flatMap((field) => [field.label, field.text])].flat().filter(Boolean).join(' ')
