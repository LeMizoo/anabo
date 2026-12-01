import type { Locale } from '@/lib/i18n'

export type LegalSection = {
  title: string
  paragraphs: string[]
  items?: string[]
}

export type LegalPageContent = {
  title: string
  description: string
  intro: string
  sections: LegalSection[]
  updated: string
}

export type LegalPageKey =
  | 'privacy-policy'
  | 'terms'
  | 'disclaimer'
  | 'payment-terms'
  | 'cookie-preferences'

const CONTENT: Record<LegalPageKey, Record<Locale, LegalPageContent>> = {
  'privacy-policy': {
    fr: {
      title: 'Politique de confidentialité',
      description: 'Informations sur les données collectées, utilisées et protégées par ANABO Roadtrip Madagascar.',
      intro: 'Cette politique explique comment nous collectons, utilisons et protégeons les informations personnelles lors de vos demandes de devis, de vos réservations et de votre navigation.',
      updated: 'Dernière mise à jour : 1er décembre 2026',
      sections: [
        { title: 'Responsable du traitement', paragraphs: ['ANABO Roadtrip Madagascar collecte les données nécessaires à la gestion des demandes de voyage et au traitement des réservations. Pour toute question, contactez-nous à contact@anabo.mg.'] },
        { title: 'Données collectées', paragraphs: ['Selon vos actions, nous pouvons collecter vos nom, prénom, adresse e-mail, téléphone, pays, dates de voyage, nombre de voyageurs, choix de circuit et message. Pour une demande de devis ou une réservation, nous conservons également les informations commerciales et les preuves nécessaires au suivi.'] },
        { title: 'Finalités', paragraphs: ['Nous utilisons ces informations pour répondre à vos demandes, préparer un devis, organiser les prestations réservées, assurer le suivi du paiement, gérer les annulations et satisfaire nos obligations administratives.'] },
        { title: 'Durée de conservation', paragraphs: ['Les données sont conservées aussi longtemps que nécessaire au suivi de la relation commerciale, à la comptabilité, aux obligations légales et à la défense de nos droits.'] },
        { title: 'Prestataires', paragraphs: ['Nous pouvons transmettre les informations strictement nécessaires à des prestataires techniques, notamment l’hébergement, l’envoi d’e-mails, les paiements, les cartes ou les services d’avis, dans le cadre de leurs fonctions.'] },
        { title: 'Vos droits', paragraphs: ['Vous pouvez demander l’accès, la rectification ou la suppression de vos données, sous réserve des obligations légales de conservation. Vous pouvez aussi retirer votre consentement pour les services optionnels.'] },
        { title: 'Sécurité', paragraphs: ['Nous appliquons des mesures techniques et organisationnelles adaptées pour limiter l’accès, la perte, l’altération ou la divulgation non autorisée des données.'] },
      ],
    },
    en: {
      title: 'Privacy Policy',
      description: 'Information about the data collected, used and protected by ANABO Roadtrip Madagascar.',
      intro: 'This policy explains how we collect, use and protect personal information when you request a quote, make a booking or browse our website.',
      updated: 'Last updated: 1 December 2026',
      sections: [
        { title: 'Data controller', paragraphs: ['ANABO Roadtrip Madagascar collects the information needed to manage travel enquiries and bookings. For any question, contact us at contact@anabo.mg.'] },
        { title: 'Data collected', paragraphs: ['Depending on your actions, we may collect your name, email address, telephone number, country, travel dates, number of travellers, tour choice and message. For a quote or booking, we also retain relevant commercial information and records needed for follow-up.'] },
        { title: 'Purposes', paragraphs: ['We use this information to respond to enquiries, prepare quotes, organise reserved services, manage payments and cancellations, and meet administrative obligations.'] },
        { title: 'Retention', paragraphs: ['Information is kept for as long as necessary for customer relationship management, accounting, legal obligations and the protection of our rights.'] },
        { title: 'Service providers', paragraphs: ['We may share strictly necessary information with technical providers such as hosting, email, payment, mapping or review services, only for their relevant functions.'] },
        { title: 'Your rights', paragraphs: ['You may request access to, correction or deletion of your data, subject to mandatory retention obligations. You may also withdraw consent for optional services.'] },
        { title: 'Security', paragraphs: ['We use appropriate technical and organisational measures to reduce unauthorised access, loss, alteration or disclosure of data.'] },
      ],
    },
    it: {
      title: 'Informativa sulla privacy',
      description: 'Informazioni sui dati raccolti, utilizzati e protetti da ANABO Roadtrip Madagascar.',
      intro: 'Questa informativa spiega come raccogliamo, utilizziamo e proteggiamo i dati personali quando richiedete un preventivo, effettuate una prenotazione o navigate sul nostro sito.',
      updated: 'Ultimo aggiornamento: 1 dicembre 2026',
      sections: [
        { title: 'Titolare del trattamento', paragraphs: ['ANABO Roadtrip Madagascar raccoglie i dati necessari alla gestione delle richieste di viaggio e delle prenotazioni. Per qualsiasi domanda, contattateci all’indirizzo contact@anabo.mg.'] },
        { title: 'Dati raccolti', paragraphs: ['A seconda delle vostre azioni, possiamo raccogliere nome, cognome, indirizzo e-mail, telefono, paese, date di viaggio, numero di viaggiatori, circuito scelto e messaggio. Per un preventivo o una prenotazione conserviamo inoltre i dati commerciali e le evidenze necessarie al follow-up.'] },
        { title: 'Finalità', paragraphs: ['Utilizziamo queste informazioni per rispondere alle richieste, preparare preventivi, organizzare i servizi prenotati, seguire i pagamenti, gestire le cancellazioni e adempiere agli obblighi amministrativi.'] },
        { title: 'Durata della conservazione', paragraphs: ['I dati sono conservati per il tempo necessario alla gestione commerciale, alla contabilità, agli obblighi legali e alla tutela dei nostri diritti.'] },
        { title: 'Fornitori', paragraphs: ['Possiamo comunicare i dati strettamente necessari a fornitori tecnici quali hosting, posta elettronica, pagamenti, mappe o servizi di recensione, esclusivamente per le loro relative funzioni.'] },
        { title: 'I vostri diritti', paragraphs: ['Potete chiedere accesso, rettifica o cancellazione dei vostri dati, salvo gli obblighi legali di conservazione. Potete inoltre revocare il consenso ai servizi facoltativi.'] },
        { title: 'Sicurezza', paragraphs: ['Applichiamo misure tecniche e organizzative appropriate per ridurre accessi non autorizzati, perdite, alterazioni o divulgazioni dei dati.'] },
      ],
    },
  },
  terms: {
    fr: { title: 'Conditions générales d’utilisation', description: 'Conditions applicables à l’utilisation du site ANABO Roadtrip Madagascar et à ses demandes de services.', intro: 'En utilisant ce site, vous acceptez les présentes conditions. Elles ne remplacent pas les conditions contractuelles propres à chaque prestation réservée.', updated: 'Dernière mise à jour : 1er décembre 2026', sections: [
      { title: 'Objet', paragraphs: ['Le site présente nos services de voyage, nos circuits et permet d’envoyer une demande de devis ou de contacter notre équipe.'] },
      { title: 'Informations publiées', paragraphs: ['Les descriptions, durées, disponibilités, images et estimations sont fournies à titre indicatif et peuvent évoluer selon la saison, les conditions routières, les hébergements ou les dispositions locales.'] },
      { title: 'Demandes de devis', paragraphs: ['Une demande de devis ne constitue pas une réservation définitive. Une prestation devient confirmée après acceptation du devis, réception éventuelle de l’acompte et confirmation écrite de notre part.'] },
      { title: 'Réservation', paragraphs: ['Avant toute réservation, vérifiez les dates, le circuit, les participants, les montants, les modalités de paiement et les conditions d’annulation indiquées dans le devis.'] },
      { title: 'Utilisation du site', paragraphs: ['Vous vous engagez à ne pas perturber le site, falsifier des informations, utiliser des moyens automatisés abusifs ou tenter d’accéder sans autorisation aux espaces administratifs.'] },
      { title: 'Propriété intellectuelle', paragraphs: ['Les contenus, textes, images, éléments graphiques et marques présents sur le site sont protégés. Toute reproduction nécessitant une autorisation doit être demandée à ANABO Roadtrip Madagascar.'] },
      { title: 'Responsabilité', paragraphs: ['Sous réserve de la loi applicable, ANABO Roadtrip Madagascar ne peut garantir l’absence permanente d’erreurs techniques ou de changement externe. Les conditions spécifiques à chaque voyage prévalent pour les prestations réservées.'] },
    ] },
    en: { title: 'Terms of Use', description: 'Terms applying to use of the ANABO Roadtrip Madagascar website and service enquiries.', intro: 'By using this website, you accept these terms. They do not replace the contractual terms applying to each reserved service.', updated: 'Last updated: 1 December 2026', sections: [
      { title: 'Purpose', paragraphs: ['This website presents our travel services and tours and allows you to request a quote or contact our team.'] },
      { title: 'Published information', paragraphs: ['Descriptions, durations, availability, images and estimates are indicative and may change according to season, road conditions, accommodation or local arrangements.'] },
      { title: 'Quote requests', paragraphs: ['A quote request is not a final booking. A service becomes confirmed after acceptance of the quote, receipt of any deposit and written confirmation from us.'] },
      { title: 'Booking', paragraphs: ['Before booking, check the dates, tour, participants, amounts, payment terms and cancellation conditions shown in the quote.'] },
      { title: 'Use of the website', paragraphs: ['You agree not to disrupt the website, falsify information, use abusive automated means or attempt to access administrative areas without authorisation.'] },
      { title: 'Intellectual property', paragraphs: ['The content, text, images, graphics and brands on this website are protected. Request permission before reproducing material where authorisation is required.'] },
      { title: 'Liability', paragraphs: ['Subject to applicable law, ANABO Roadtrip Madagascar cannot guarantee the absence of all technical errors or external changes. The specific terms for each trip prevail for reserved services.'] },
    ] },
    it: { title: 'Termini di utilizzo', description: 'Termini applicabili all’utilizzo del sito ANABO Roadtrip Madagascar e alle richieste di servizi.', intro: 'Utilizzando questo sito accettate i presenti termini. Essi non sostituiscono le condizioni contrattuali specifiche di ciascun servizio prenotato.', updated: 'Ultimo aggiornamento: 1 dicembre 2026', sections: [
      { title: 'Oggetto', paragraphs: ['Il sito presenta i nostri servizi di viaggio e circuiti e consente di richiedere un preventivo o contattare il nostro team.'] },
      { title: 'Informazioni pubblicate', paragraphs: ['Descrizioni, durate, disponibilità, immagini e stime sono indicative e possono cambiare in base alla stagione, alle condizioni stradali, agli alloggi o alle disposizioni locali.'] },
      { title: 'Richieste di preventivo', paragraphs: ['Una richiesta di preventivo non costituisce una prenotazione definitiva. Un servizio diventa confermato dopo l’accettazione del preventivo, l’eventuale ricezione dell’acconto e la conferma scritta da parte nostra.'] },
      { title: 'Prenotazione', paragraphs: ['Prima della prenotazione, verificate date, circuito, partecipanti, importi, modalità di pagamento e condizioni di cancellazione indicate nel preventivo.'] },
      { title: 'Utilizzo del sito', paragraphs: ['Vi impegnate a non disturbare il sito, falsificare informazioni, usare mezzi automatici abusivi o tentare accessi non autorizzati alle aree amministrative.'] },
      { title: 'Proprietà intellettuale', paragraphs: ['Contenuti, testi, immagini, elementi grafici e marchi presenti sul sito sono protetti. Qualsiasi riproduzione soggetta ad autorizzazione deve essere richiesta ad ANABO Roadtrip Madagascar.'] },
      { title: 'Responsabilità', paragraphs: ['Fatte salve le norme applicabili, ANABO Roadtrip Madagascar non può garantire l’assenza permanente di errori tecnici o cambiamenti esterni. Per i servizi prenotati prevalgono le condizioni specifiche di ciascun viaggio.'] },
    ] },
  },
  disclaimer: {
    fr: { title: 'Avertissement et limites de responsabilité', description: 'Limites concernant les informations, estimations, itinéraires et services présentés sur ANABO Roadtrip Madagascar.', intro: 'Les informations du site sont destinées à aider à la planification. Elles ne constituent pas une garantie contractuelle jusqu’à l’établissement d’un devis accepté.', updated: 'Dernière mise à jour : 1er décembre 2026', sections: [
      { title: 'Informations générales', paragraphs: ['Les durées, prix indicatifs, itinéraires, photographies et descriptions peuvent être modifiés en fonction des conditions locales, météo, saison, disponibilité des hébergements ou modifications de l’état des routes.'] },
      { title: 'Voyage et sécurité', paragraphs: ['Chaque voyage comporte des risques liés aux routes, à la nature, à la météo et aux services locaux. Les consignes données par les autorités et votre chauffeur-guide doivent être respectées.'] },
      { title: 'Documents de voyage', paragraphs: ['Il vous appartient de vérifier la validité de vos passeports, visas, assurances, vaccins et autres documents requis. ANABO Roadtrip Madagascar peut fournir des indications générales sans garantir l’obtention d’un document officiel.'] },
      { title: 'Services tiers', paragraphs: ['Le site peut contenir des liens ou contenus fournis par des tiers. Leur disponibilité et leurs conditions relèvent de ces tiers ; aucun contrôle permanent ne peut être garanti.'] },
      { title: 'Responsabilité contractuelle', paragraphs: ['Les conditions exactes de chaque voyage, les montants, les prestations incluses, les limites d’annulation et les responsabilités sont définies dans le devis accepté et les documents remis avant le départ.'] },
    ] },
    en: { title: 'Disclaimer and limitation of liability', description: 'Limitations concerning information, estimates, itineraries and services presented by ANABO Roadtrip Madagascar.', intro: 'Information on this website is intended to help with planning. It is not a contractual guarantee until an accepted quote is issued.', updated: 'Last updated: 1 December 2026', sections: [
      { title: 'General information', paragraphs: ['Durations, indicative prices, itineraries, photographs and descriptions may change according to local conditions, weather, season, accommodation availability or road conditions.'] },
      { title: 'Travel and safety', paragraphs: ['Every trip involves risks related to roads, nature, weather and local services. Official instructions and directions from your driver-guide must be followed.'] },
      { title: 'Travel documents', paragraphs: ['You are responsible for checking the validity of passports, visas, insurance, vaccinations and any other required documents. ANABO Roadtrip Madagascar may provide general guidance but cannot guarantee issuance of an official document.'] },
      { title: 'Third-party services', paragraphs: ['The website may contain links or content supplied by third parties. Their availability and terms are governed by those parties and cannot be permanently controlled by us.'] },
      { title: 'Contractual liability', paragraphs: ['The exact terms of each trip, amounts, included services, cancellation limits and responsibilities are set out in the accepted quote and documents provided before departure.'] },
    ] },
    it: { title: 'Avvertenza e limiti di responsabilità', description: 'Limiti riguardanti informazioni, stime, itinerari e servizi presentati da ANABO Roadtrip Madagascar.', intro: 'Le informazioni del sito sono destinate a facilitare la pianificazione. Non costituiscono garanzia contrattuale fino alla emissione di un preventivo accettato.', updated: 'Ultimo aggiornamento: 1 dicembre 2026', sections: [
      { title: 'Informazioni generali', paragraphs: ['Durate, prezzi indicativi, itinerari, fotografie e descrizioni possono cambiare in base alle condizioni locali, al meteo, alla stagione, alla disponibilità degli alloggi o alle condizioni stradali.'] },
      { title: 'Viaggio e sicurezza', paragraphs: ['Ogni viaggio comporta rischi legati alle strade, alla natura, al meteo e ai servizi locali. Devono essere rispettate le disposizioni delle autorità e le indicazioni del vostro autista-guida.'] },
      { title: 'Documenti di viaggio', paragraphs: ['Spetta a voi verificare la validità di passaporti, visti, assicurazioni, vaccinazioni e altri documenti richiesti. ANABO Roadtrip Madagascar può fornire indicazioni generali, ma non garantisce il rilascio di documenti ufficiali.'] },
      { title: 'Servizi di terze parti', paragraphs: ['Il sito può contenere link o contenuti forniti da terzi. Disponibilità e condizioni sono controllate da tali soggetti e non possono essere garantite in modo permanente da noi.'] },
      { title: 'Responsabilità contrattuale', paragraphs: ['Condizioni esatte di ciascun viaggio, importi, servizi inclusi, limiti di cancellazione e responsabilità sono definiti nel preventivo accettato e nei documenti consegnati prima della partenza.'] },
    ] },
  },
  'payment-terms': {
    fr: { title: 'Conditions de paiement et de réservation', description: 'Modalités de devis, acompte, solde, confirmation et remboursement des voyages ANABO Roadtrip Madagascar.', intro: 'Les modalités exactes sont reprises dans chaque devis accepté. Le montant et le calendrier du paiement peuvent être adaptés selon les prestations réservées.', updated: 'Dernière mise à jour : 1er décembre 2026', sections: [
      { title: 'Estimation et devis', paragraphs: ['Le montant affiché sur le site est une estimation ou un prix calculé selon les informations disponibles. Le devis personnalisé confirme les prestations, la durée, les options et le montant définitif proposé.'] },
      { title: 'Acompte', paragraphs: ['Une réservation devient confirmée après acceptation du devis et réception de l’acompte fixé dans les paramètres de paiement ou indiqué dans le devis. La référence du devis doit être utilisée comme motif de paiement.'] },
      { title: 'Solde', paragraphs: ['Le solde est exigible aux conditions indiquées dans le devis accepté. Toute modification des prestations peut entraîner une nouvelle ventilation du montant.'] },
      { title: 'Moyens de paiement', paragraphs: ['Les moyens disponibles sont indiqués sur le devis et sur la page de suivi. Les frais éventuels facturés par votre établissement ou prestataire de paiement restent à votre charge.'] },
      { title: 'Confirmation', paragraphs: ['L’envoi d’un devis ne vaut pas paiement ni confirmation définitive. La réservation est confirmée lorsque ANABO Roadtrip Madagascar a reçu l’acompte requis et a envoyé la confirmation.'] },
      { title: 'Annulation', paragraphs: ['Les règles d’annulation, de remboursement et de départ anticipé sont détaillées sur la page Annulation et remboursement, ainsi que dans le devis accepté.'] },
      { title: 'Litige ou erreur de paiement', paragraphs: ['En cas d’erreur ou de retard, contactez-nous rapidement avec votre référence, la preuve de paiement et la date de l’opération afin que nous puissions vérifier la transaction.'] },
    ] },
    en: { title: 'Payment and Booking Terms', description: 'Terms for quotes, deposits, balances, confirmation and refunds for ANABO Roadtrip Madagascar trips.', intro: 'Exact terms are repeated in each accepted quote. The payment amount and schedule may be adapted to the reserved services.', updated: 'Last updated: 1 December 2026', sections: [
      { title: 'Estimate and quote', paragraphs: ['The amount shown on the website is an estimate or a price calculated from the information available. The personalised quote confirms the services, duration, options and proposed final amount.'] },
      { title: 'Deposit', paragraphs: ['A booking becomes confirmed after acceptance of the quote and receipt of the deposit stated in the payment settings or shown in the quote. Use the quote reference as the payment description.'] },
      { title: 'Balance', paragraphs: ['The balance is due under the terms stated in the accepted quote. Changes to services may require a revised breakdown of the amount.'] },
      { title: 'Payment methods', paragraphs: ['Available methods are shown in the quote and tracking page. Fees charged by your bank or payment provider remain your responsibility.'] },
      { title: 'Confirmation', paragraphs: ['Sending a quote is not payment or final confirmation. The booking is confirmed once ANABO Roadtrip Madagascar has received the required deposit and sent written confirmation.'] },
      { title: 'Cancellation', paragraphs: ['Cancellation, refund and early-departure rules are detailed on the Cancellation and refund page and in the accepted quote.'] },
      { title: 'Payment issue or dispute', paragraphs: ['If an error or delay occurs, contact us promptly with your reference, proof of payment and transaction date so we can investigate.'] },
    ] },
    it: { title: 'Condizioni di pagamento e prenotazione', description: 'Modalità di preventivo, acconto, saldo, conferma e rimborso dei viaggi ANABO Roadtrip Madagascar.', intro: 'Le modalità esatte sono riportate in ciascun preventivo accettato. Importo e calendario possono essere adattati ai servizi prenotati.', updated: 'Ultimo aggiornamento: 1 dicembre 2026', sections: [
      { title: 'Stima e preventivo', paragraphs: ['L’importo mostrato sul sito è una stima o un prezzo calcolato sulle informazioni disponibili. Il preventivo personalizzato conferma servizi, durata, opzioni e importo finale proposto.'] },
      { title: 'Acconto', paragraphs: ['Una prenotazione diventa confermata dopo l’accettazione del preventivo e la ricezione dell’acconto indicato nelle impostazioni di pagamento o nel preventivo. Utilizzate il riferimento del preventivo come causale.'] },
      { title: 'Saldo', paragraphs: ['Il saldo è dovuto secondo i termini indicati nel preventivo accettato. Eventuali modifiche ai servizi possono richiedere una nuova ripartizione dell’importo.'] },
      { title: 'Metodi di pagamento', paragraphs: ['I metodi disponibili sono indicati nel preventivo e nella pagina di monitoraggio. Eventuali commissioni applicate dalla banca o dal fornitore di pagamento restano a vostro carico.'] },
      { title: 'Conferma', paragraphs: ['L’invio di un preventivo non vale come pagamento o conferma definitiva. La prenotazione è confermata quando ANABO Roadtrip Madagascar ha ricevuto l’acconto richiesto e inviato la conferma.'] },
      { title: 'Cancellazione', paragraphs: ['Le regole di cancellazione, rimborso e partenza anticipata sono illustrate nella pagina Cancellazione e rimborso e nel preventivo accettato.'] },
      { title: 'Problema o contestazione', paragraphs: ['In caso di errore o ritardo, contattateci tempestivamente con il vostro riferimento, la prova di pagamento e la data dell’operazione affinché possiamo verificare la transazione.'] },
    ] },
  },
  'cookie-preferences': {
    fr: { title: 'Gestion des préférences de cookies', description: 'Accepter ou refuser les cookies optionnels utilisés sur ANABO Roadtrip Madagascar.', intro: 'Gérez ici votre choix relatif aux cookies optionnels. Les cookies strictement nécessaires restent actifs pour assurer le fonctionnement du site.', updated: 'Dernière mise à jour : 1er décembre 2026', sections: [
      { title: 'Cookies strictement nécessaires', paragraphs: ['Ils permettent au site de fonctionner et mémorisent, notamment, votre langue ou votre choix de consentement aux cookies.'], items: ['Toujours actifs'] },
      { title: 'Cookies facultatifs', paragraphs: ['Ils concernent les contenus tiers susceptibles de charger des mesures d’audience ou des services d’avis. Vous pouvez accepter ou refuser ce dépôt.'] },
    ] },
    en: { title: 'Cookie Preferences', description: 'Accept or reject optional cookies used by ANABO Roadtrip Madagascar.', intro: 'Manage your choice for optional cookies here. Strictly necessary cookies remain active to keep the website working.', updated: 'Last updated: 1 December 2026', sections: [
      { title: 'Strictly necessary cookies', paragraphs: ['They allow the website to work and may remember your language or cookie-consent choice.'], items: ['Always active'] },
      { title: 'Optional cookies', paragraphs: ['These concern third-party content that may load audience measurement or review services. You can accept or reject this storage.'] },
    ] },
    it: { title: 'Gestione delle preferenze sui cookie', description: 'Accettare o rifiutare i cookie facoltativi utilizzati da ANABO Roadtrip Madagascar.', intro: 'Gestite qui la vostra scelta sui cookie facoltativi. I cookie strettamente necessari restano attivi per garantire il funzionamento del sito.', updated: 'Ultimo aggiornamento: 1 dicembre 2026', sections: [
      { title: 'Cookie strettamente necessari', paragraphs: ['Permettono al sito di funzionare e possono ricordare la lingua o la scelta relativa ai cookie.'], items: ['Sempre attivi'] },
      { title: 'Cookie facoltativi', paragraphs: ['Riguardano contenuti di terze parti che possono caricare strumenti di misurazione del pubblico o servizi di recensione. Potete accettare o rifiutare questo salvataggio.'] },
    ] },
  },
}

export function getLegalPage(key: LegalPageKey, locale: string): LegalPageContent | null {
  if (!Object.prototype.hasOwnProperty.call(CONTENT, key)) return null
  if (!['en', 'fr', 'it'].includes(locale)) return null
  return CONTENT[key][locale as Locale]
}
