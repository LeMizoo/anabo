import type { Locale } from '@/lib/i18n'
import { LEGAL_IDENTITY as ID } from '@/lib/contact'

/** Numéros affichés sans retour à la ligne au milieu. */
const nbsp = (value: string) => value.replace(/ /g, ' ')
const PHONE = nbsp(ID.phone)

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

/** Valeurs lues dans Admin > Paiement et acompte, insérées dans les textes ({deposit}, {method}, {phone}, {holder}). */
export type PaymentValues = { deposit: number; method: string; phone: string; holder: string | null }

const UPDATED = {
  fr: 'Dernière mise à jour : 1er décembre 2026',
  en: 'Last updated: 1 December 2026',
  it: 'Ultimo aggiornamento: 1° dicembre 2026',
}

// Identité de l'entreprise, reprise sur les pages qui en ont besoin.
const IDENTITY: Record<Locale, string[]> = {
  fr: [
    `Nom commercial : ${ID.name}`,
    `Raison sociale : ${ID.legalName}`,
    `Activité : ${ID.activity}`,
    `Descriptif commercial : ${ID.commercialDescription}`,
    `Adresse : ${ID.address}`,
    `Téléphone / WhatsApp : ${PHONE}`,
    `E-mail : ${ID.email}`,
    `Domaine principal : ${ID.mainDomain}`,
    `Sous-domaine du site : ${ID.website}`,
    `Alias : ${ID.domainAlias}`,
    `NIF : ${ID.nif} · STAT : ${ID.stat}`,
  ],
  en: [
    `Trade name: ${ID.name}`,
    `Registered name / legal form: ${ID.legalName}`,
    `Activity: Vehicle rental with a driver-guide and organisation of tourist tours in Madagascar.`,
    `Commercial description: ${ID.commercialDescription}`,
    `Address: ${ID.address}`,
    `Telephone / WhatsApp: ${PHONE}`,
    `Email: ${ID.email}`,
    `Main domain: ${ID.mainDomain}`,
    `Website subdomain: ${ID.website}`,
    `Alias: ${ID.domainAlias}`,
    `Tax ID (NIF): ${ID.nif} · Statistical ID (STAT): ${ID.stat}`,
  ],
  it: [
    `Nome commerciale: ${ID.name}`,
    `Ragione sociale / forma giuridica: ${ID.legalName}`,
    `Attività: Noleggio di veicoli con autista-guida e organizzazione di circuiti turistici in Madagascar.`,
    `Descrizione commerciale: ${ID.commercialDescription}`,
    `Indirizzo: ${ID.address}`,
    `Telefono / WhatsApp: ${PHONE}`,
    `E-mail: ${ID.email}`,
    `Dominio principale: ${ID.mainDomain}`,
    `Sottodominio del sito: ${ID.website}`,
    `Alias: ${ID.domainAlias}`,
    `Codice fiscale (NIF): ${ID.nif} · Numero statistico (STAT): ${ID.stat}`,
  ],
}

const CONTENT: Record<LegalPageKey, Record<Locale, LegalPageContent>> = {
  'privacy-policy': {
    fr: {
      title: 'Politique de confidentialité',
      description: 'Données collectées par ANABO Roadtrip Madagascar lors d’une demande de devis ou d’une réservation, utilisation, conservation et droits des voyageurs.',
      intro: 'Cette politique explique quelles informations nous recueillons lorsque vous nous contactez, demandez un devis ou réservez un voyage, pourquoi nous les utilisons et comment vous pouvez exercer vos droits.',
      updated: UPDATED.fr,
      sections: [
        { title: 'Responsable du traitement', paragraphs: ['Les données sont traitées par :'], items: IDENTITY.fr },
        { title: 'Données recueillies', paragraphs: ['Lorsque vous remplissez un formulaire : nom, prénom, e-mail, téléphone, pays, circuit(s) choisi(s), dates de voyage, nombre d’adultes et d’enfants, véhicule souhaité et votre message.', 'Si vous ouvrez un compte My Way avec Google, nous recevons votre nom, votre adresse e-mail vérifiée et un identifiant Google unique. Nous enregistrons ces informations avec les circuits de votre panier afin de retrouver votre compte sur vos appareils.', 'Pour une réservation : le devis accepté (date et heure d’acceptation), l’acompte et le solde reçus, ainsi que les échanges utiles au suivi. Nous ne recueillons aucune donnée bancaire sur le site.'] },
        { title: 'Utilisation', paragraphs: ['Ces informations servent uniquement à répondre à votre demande, établir et suivre votre devis, organiser le voyage (véhicule, chauffeur-guide, hébergements réservés à votre demande), suivre les paiements, traiter une éventuelle annulation et tenir notre comptabilité.', 'My Way utilise l’adresse Google vérifiée pour retrouver les demandes portant la même adresse et afficher votre panier. Nous n’accédons pas au mot de passe de votre compte Google.', 'Elles ne sont ni vendues ni utilisées pour de la publicité.'] },
        { title: 'Langue du site', paragraphs: ['À votre première visite, la langue du site est choisie d’après le pays de votre adresse IP : français pour les pays francophones, italien pour l’Italie, sinon la langue de votre navigateur ou l’anglais. Vous pouvez en changer à tout moment avec les drapeaux.', 'Le pays est déterminé sur notre serveur avec la base « IP to Country Lite » de DB-IP (db-ip.com, licence CC BY 4.0) : votre adresse IP n’est transmise à aucun service extérieur et n’est pas conservée.'] },
        { title: 'Destinataires', paragraphs: ['Votre demande est lue par notre équipe et, une fois le voyage confirmé, par le chauffeur-guide qui vous accompagne. Seules les informations strictement nécessaires sont confiées à nos prestataires techniques :'], items: [`l’hébergement du site : ${ID.host} ;`, 'Google, qui vérifie l’identité et transmet les informations de base nécessaires à l’authentification My Way ;', 'l’envoi des e-mails de confirmation : Resend ;', 'les hébergements, parcs ou prestataires locaux que vous nous demandez de réserver ;', 'WhatsApp, si vous choisissez de nous écrire par ce canal.'] },
        { title: 'Durée de conservation', paragraphs: ['Les données d’une demande sont conservées le temps nécessaire à son suivi, puis archivées ; vous pouvez demander leur suppression à tout moment. Les informations de compte et de panier My Way sont conservées jusqu’à la fermeture du compte ou à votre demande de suppression. Celles d’un voyage réalisé sont conservées le temps imposé par nos obligations comptables et fiscales.'] },
        { title: 'Vos droits', paragraphs: [`Vous pouvez demander à consulter, corriger ou supprimer vos données, ou vous opposer à leur utilisation, en écrivant à ${ID.email}. Nous vous répondons dans les meilleurs délais. Les données que la loi nous oblige à conserver (facturation) ne peuvent être supprimées qu’à l’issue de ce délai.`, 'Ces règles s’appliquent conformément à la législation malgache et, pour les voyageurs résidant dans l’Union européenne, au Règlement général sur la protection des données (RGPD).'] },
        { title: 'Sécurité', paragraphs: ['Le site est servi en HTTPS. My Way vérifie l’adresse e-mail confirmée par Google et utilise une session sécurisée; aucun mot de passe Google n’est enregistré sur le site. L’espace d’administration est réservé à notre équipe, protégé par mot de passe, et chaque membre n’accède qu’aux informations utiles à son rôle.'] },
        { title: 'Cookies', paragraphs: ['La connexion et le maintien de la session My Way utilisent des cookies strictement nécessaires. Les autres cookies sont décrits dans la politique de cookies ; vous pouvez modifier votre choix à tout moment sur la page « Préférences de cookies ».'] },
      ],
    },
    en: {
      title: 'Privacy Policy',
      description: 'Data collected by ANABO Roadtrip Madagascar when you request a quote or book a trip, how it is used and kept, and your rights.',
      intro: 'This policy explains what information we collect when you contact us, request a quote or book a trip, why we use it and how you can exercise your rights.',
      updated: UPDATED.en,
      sections: [
        { title: 'Data controller', paragraphs: ['Your data is processed by:'], items: IDENTITY.en },
        { title: 'Data collected', paragraphs: ['When you fill in a form: first name, last name, email, telephone, country, chosen tour(s), travel dates, number of adults and children, preferred vehicle and your message.', 'If you create a My Way account with Google, we receive your name, verified email address and a unique Google account identifier. We store these with your selected tours so your basket is available across devices.', 'For a booking: the accepted quote (date and time of acceptance), the deposit and balance received, and the messages needed to follow up your trip. No bank card details are collected on the website.'] },
        { title: 'How we use it', paragraphs: ['This information is used only to answer your enquiry, prepare and follow up your quote, organise the trip (vehicle, driver-guide, accommodation booked at your request), track payments, handle any cancellation and keep our accounts.', 'My Way uses your verified Google email to find requests made with the same address and display your tour basket. We do not access your Google password.', 'It is never sold or used for advertising.'] },
        { title: 'Website language', paragraphs: ['On your first visit, the website language is chosen from the country of your IP address: French for French-speaking countries, Italian for Italy, otherwise your browser language or English. You can change it at any time with the flags.', 'The country is determined on our server using the DB-IP “IP to Country Lite” database (db-ip.com, CC BY 4.0 licence): your IP address is not sent to any outside service and is not stored.'] },
        { title: 'Recipients', paragraphs: ['Your enquiry is read by our team and, once the trip is confirmed, by the driver-guide travelling with you. Only strictly necessary information is shared with our technical providers:'], items: [`website hosting: ${ID.host};`, 'Google, which verifies your identity and provides the basic information needed for My Way authentication;', 'confirmation emails: Resend;', 'the accommodation, parks or local providers you ask us to book;', 'WhatsApp, if you choose to contact us that way.'] },
        { title: 'Retention', paragraphs: ['Enquiry data is kept as long as needed to follow it up, then archived; you can ask for it to be deleted at any time. My Way account and basket information is kept until account closure or your deletion request. Data for a completed trip is kept for the period required by our accounting and tax obligations.'] },
        { title: 'Your rights', paragraphs: [`You may ask to access, correct or delete your data, or object to its use, by writing to ${ID.email}. We will reply as soon as possible. Data we are legally required to keep (invoicing) can only be deleted once that period has ended.`, 'These rules apply under Malagasy law and, for travellers living in the European Union, under the General Data Protection Regulation (GDPR).'] },
        { title: 'Security', paragraphs: ['The website is served over HTTPS. My Way verifies the email confirmed by Google and uses a secure session; the website does not store your Google password. The administration area is reserved for our team, password-protected, and each member only sees the information needed for their role.'] },
        { title: 'Cookies', paragraphs: ['Signing in to and maintaining a My Way session requires strictly necessary cookies. Other cookies are described in the cookie policy; you can change your choice at any time on the “Cookie Preferences” page.'] },
      ],
    },
    it: {
      title: 'Informativa sulla privacy',
      description: 'Dati raccolti da ANABO Roadtrip Madagascar quando chiedete un preventivo o prenotate un viaggio, come li usiamo e conserviamo, e i vostri diritti.',
      intro: 'Questa informativa spiega quali informazioni raccogliamo quando ci contattate, chiedete un preventivo o prenotate un viaggio, perché le usiamo e come potete esercitare i vostri diritti.',
      updated: UPDATED.it,
      sections: [
        { title: 'Titolare del trattamento', paragraphs: ['I vostri dati sono trattati da:'], items: IDENTITY.it },
        { title: 'Dati raccolti', paragraphs: ['Quando compilate un modulo: nome, cognome, e-mail, telefono, paese, circuito o circuiti scelti, date di viaggio, numero di adulti e bambini, veicolo desiderato e il vostro messaggio.', 'Se create un account My Way con Google, riceviamo il vostro nome, l’indirizzo e-mail verificato e un identificativo Google univoco. Li conserviamo insieme ai circuiti scelti per ritrovare il carrello sui vostri dispositivi.', 'Per una prenotazione: il preventivo accettato (data e ora dell’accettazione), l’acconto e il saldo ricevuti e i messaggi utili a seguire il viaggio. Sul sito non raccogliamo alcun dato bancario.'] },
        { title: 'Utilizzo', paragraphs: ['Queste informazioni servono solo a rispondere alla vostra richiesta, preparare e seguire il preventivo, organizzare il viaggio (veicolo, autista-guida, alloggi prenotati su vostra richiesta), seguire i pagamenti, gestire un’eventuale cancellazione e tenere la contabilità.', 'My Way usa l’e-mail Google verificata per ritrovare le richieste associate allo stesso indirizzo e mostrare il carrello. Non accediamo alla password Google.', 'Non vengono mai vendute né usate a fini pubblicitari.'] },
        { title: 'Lingua del sito', paragraphs: ['Alla vostra prima visita, la lingua del sito è scelta in base al paese del vostro indirizzo IP: francese per i paesi francofoni, italiano per l’Italia, altrimenti la lingua del browser o l’inglese. Potete cambiarla in qualsiasi momento con le bandiere.', 'Il paese è determinato sul nostro server con il database «IP to Country Lite» di DB-IP (db-ip.com, licenza CC BY 4.0): il vostro indirizzo IP non viene inviato ad alcun servizio esterno né conservato.'] },
        { title: 'Destinatari', paragraphs: ['La vostra richiesta è letta dal nostro team e, una volta confermato il viaggio, dall’autista-guida che vi accompagna. Ai nostri fornitori tecnici affidiamo solo le informazioni strettamente necessarie:'], items: [`hosting del sito: ${ID.host};`, 'Google, che verifica l’identità e fornisce le informazioni di base necessarie per l’autenticazione My Way;', 'invio delle e-mail di conferma: Resend;', 'gli alloggi, i parchi o i fornitori locali che ci chiedete di prenotare;', 'WhatsApp, se scegliete di scriverci con questo canale.'] },
        { title: 'Conservazione', paragraphs: ['I dati di una richiesta sono conservati per il tempo necessario a seguirla, poi archiviati; potete chiederne la cancellazione in qualsiasi momento. Le informazioni dell’account e del carrello My Way sono conservate fino alla chiusura dell’account o a una vostra richiesta di cancellazione. Quelli di un viaggio effettuato sono conservati per il tempo imposto dagli obblighi contabili e fiscali.'] },
        { title: 'I vostri diritti', paragraphs: [`Potete chiedere di consultare, correggere o cancellare i vostri dati, oppure opporvi al loro utilizzo, scrivendo a ${ID.email}. Vi rispondiamo il prima possibile. I dati che la legge ci obbliga a conservare (fatturazione) possono essere cancellati solo al termine di tale periodo.`, 'Queste regole si applicano secondo la legge malgascia e, per i viaggiatori residenti nell’Unione europea, secondo il Regolamento generale sulla protezione dei dati (GDPR).'] },
        { title: 'Sicurezza', paragraphs: ['Il sito è servito in HTTPS. My Way verifica l’e-mail confermata da Google e usa una sessione sicura; il sito non conserva la password Google. L’area di amministrazione è riservata al nostro team, protetta da password, e ogni membro vede solo le informazioni utili al proprio ruolo.'] },
        { title: 'Cookie', paragraphs: ['L’accesso e il mantenimento della sessione My Way richiedono cookie strettamente necessari. Gli altri cookie sono descritti nella cookie policy; potete cambiare la vostra scelta in qualsiasi momento nella pagina «Preferenze sui cookie».'] },
      ],
    },
  },

  terms: {
    fr: {
      title: 'Conditions générales d’utilisation',
      description: 'Conditions d’utilisation du site ANABO Roadtrip Madagascar : éditeur, informations publiées, demandes de devis et propriété des contenus.',
      intro: 'Ces conditions encadrent l’utilisation du site. Les conditions propres à chaque voyage (prestations, montant, paiement, annulation) figurent dans le devis que vous acceptez.',
      updated: UPDATED.fr,
      sections: [
        { title: 'Éditeur du site', paragraphs: ['Le site est édité par :'], items: [...IDENTITY.fr, `Hébergement : ${ID.host}`] },
        { title: 'Objet du site', paragraphs: ['Le site présente la location de voiture avec chauffeur-guide à Madagascar, nos circuits et le voyage sur mesure. Il permet d’obtenir une estimation, d’envoyer une demande de devis, de suivre cette demande et de nous contacter.'] },
        { title: 'Informations publiées', paragraphs: ['Les programmes, durées, photos et estimations sont donnés à titre indicatif : ils peuvent varier selon la saison, l’état des routes et les disponibilités. L’estimation affichée dans le formulaire est calculée à partir de nos tarifs du moment ; le montant qui engage est celui du devis accepté.'] },
        { title: 'Demande de devis et réservation', paragraphs: ['Une demande de devis est gratuite et n’engage à rien. Le voyage est réservé lorsque vous acceptez le devis en ligne et que l’acompte est reçu ; nous vous le confirmons alors par écrit. Avant d’accepter, vérifiez les dates, le circuit, le nombre de voyageurs, le montant et les conditions d’annulation.'] },
        { title: 'Utilisation du site', paragraphs: ['Vous vous engagez à fournir des informations exactes, à ne pas perturber le fonctionnement du site et à ne pas tenter d’accéder à l’espace d’administration.'] },
        { title: 'Propriété des contenus', paragraphs: ['Les textes, photos, logos et éléments graphiques du site appartiennent à ANABO Roadtrip Madagascar ou à leurs auteurs. Toute reproduction sans autorisation écrite est interdite.'] },
        { title: 'Responsabilité', paragraphs: ['Nous mettons tout en œuvre pour que les informations soient exactes et le site disponible, sans pouvoir garantir l’absence d’erreur ou d’interruption. Pour un voyage réservé, ce sont les conditions du devis accepté qui s’appliquent.'] },
        { title: 'Droit applicable', paragraphs: ['Ces conditions sont soumises au droit malgache. En cas de désaccord, nous recherchons d’abord une solution amiable : écrivez-nous.'] },
      ],
    },
    en: {
      title: 'Terms of Use',
      description: 'Terms of use of the ANABO Roadtrip Madagascar website: publisher, published information, quote requests and ownership of content.',
      intro: 'These terms govern the use of the website. The terms of each trip (services, amount, payment, cancellation) are set out in the quote you accept.',
      updated: UPDATED.en,
      sections: [
        { title: 'Website publisher', paragraphs: ['The website is published by:'], items: [...IDENTITY.en, `Hosting: ${ID.host}`] },
        { title: 'Purpose of the website', paragraphs: ['The website presents car rental with a driver-guide in Madagascar, our tours and tailor-made trips. It lets you get an estimate, send a quote request, track it and contact us.'] },
        { title: 'Published information', paragraphs: ['Itineraries, durations, photos and estimates are indicative: they may vary with the season, road conditions and availability. The estimate shown in the form is calculated from our current rates; the binding amount is the one in the accepted quote.'] },
        { title: 'Quote request and booking', paragraphs: ['A quote request is free and without obligation. The trip is booked once you accept the quote online and the deposit is received; we then confirm it in writing. Before accepting, check the dates, tour, number of travellers, amount and cancellation terms.'] },
        { title: 'Use of the website', paragraphs: ['You agree to provide accurate information, not to disrupt the website and not to attempt to access the administration area.'] },
        { title: 'Ownership of content', paragraphs: ['The texts, photos, logos and graphics on the website belong to ANABO Roadtrip Madagascar or to their authors. Any reproduction without written permission is prohibited.'] },
        { title: 'Liability', paragraphs: ['We do our best to keep the information accurate and the website available, but cannot guarantee it is free of errors or interruptions. For a booked trip, the terms of the accepted quote apply.'] },
        { title: 'Governing law', paragraphs: ['These terms are governed by Malagasy law. In case of disagreement, we first look for an amicable solution: write to us.'] },
      ],
    },
    it: {
      title: 'Termini di utilizzo',
      description: 'Termini di utilizzo del sito ANABO Roadtrip Madagascar: editore, informazioni pubblicate, richieste di preventivo e proprietà dei contenuti.',
      intro: 'Questi termini regolano l’uso del sito. Le condizioni di ogni viaggio (servizi, importo, pagamento, cancellazione) sono indicate nel preventivo che accetti.',
      updated: UPDATED.it,
      sections: [
        { title: 'Editore del sito', paragraphs: ['Il sito è pubblicato da:'], items: [...IDENTITY.it, `Hosting: ${ID.host}`] },
        { title: 'Scopo del sito', paragraphs: ['Il sito presenta il noleggio auto con autista-guida in Madagascar, i nostri circuiti e il viaggio su misura. Ti permette di ottenere una stima, inviare una richiesta di preventivo, seguirla e contattarci.'] },
        { title: 'Informazioni pubblicate', paragraphs: ['Programmi, durate, foto e stime sono indicativi: possono variare con la stagione, lo stato delle strade e la disponibilità. La stima mostrata nel modulo è calcolata con le nostre tariffe attuali; l’importo vincolante è quello del preventivo accettato.'] },
        { title: 'Richiesta di preventivo e prenotazione', paragraphs: ['La richiesta di preventivo è gratuita e senza impegno. Il viaggio è prenotato quando accettate il preventivo online e l’acconto è ricevuto; ve lo confermiamo allora per iscritto. Prima di accettare, controllate date, circuito, numero di viaggiatori, importo e condizioni di cancellazione.'] },
        { title: 'Uso del sito', paragraphs: ['Ti impegni a fornire informazioni corrette, a non disturbare il funzionamento del sito e a non tentare di accedere all’area di amministrazione.'] },
        { title: 'Proprietà dei contenuti', paragraphs: ['Testi, foto, loghi ed elementi grafici del sito appartengono ad ANABO Roadtrip Madagascar o ai rispettivi autori. È vietata qualsiasi riproduzione senza autorizzazione scritta.'] },
        { title: 'Responsabilità', paragraphs: ['Facciamo il possibile perché le informazioni siano corrette e il sito disponibile, senza poter garantire l’assenza di errori o interruzioni. Per un viaggio prenotato valgono le condizioni del preventivo accettato.'] },
        { title: 'Legge applicabile', paragraphs: ['Questi termini sono regolati dalla legge malgascia. In caso di disaccordo cerchiamo prima una soluzione amichevole: scriveteci.'] },
      ],
    },
  },

  disclaimer: {
    fr: {
      title: 'Avertissement',
      description: 'Limites des informations, estimations et itinéraires présentés sur le site ANABO Roadtrip Madagascar.',
      intro: 'Le site vous aide à préparer votre voyage. Seul le devis accepté engage ANABO Roadtrip Madagascar sur un programme et un montant.',
      updated: UPDATED.fr,
      sections: [
        { title: 'Programmes et estimations', paragraphs: ['Les durées des circuits varient selon la saison et l’état des routes ; l’estimation affichée correspond à la durée du programme et aux tarifs du moment. Le carburant est compris : circuit, éventuels jours de retour à vide du véhicule vers Antananarivo et déplacements pendant les visites. Les droits d’accès aux visites et les entrées de parcs restent à la charge du voyageur.'] },
        { title: 'Routes, météo et sécurité', paragraphs: ['À Madagascar, certaines pistes deviennent difficiles, voire impraticables, en saison des pluies (novembre à mars). Pour votre sécurité, votre chauffeur-guide peut adapter l’itinéraire ou l’horaire ; merci de suivre ses consignes et celles des autorités et des guides des parcs.'] },
        { title: 'Documents, santé et assurance', paragraphs: ['Il vous appartient de vérifier votre passeport, votre visa, les vaccins recommandés et de souscrire une assurance voyage (assistance, rapatriement, annulation). Nos conseils de voyage sont donnés à titre indicatif.'] },
        { title: 'Photos et liens', paragraphs: ['Les photos illustrent des lieux visités lors de nos circuits ; les paysages et la faune observés peuvent différer. Les liens vers d’autres sites (cartes, avis, réseaux sociaux) relèvent de leurs éditeurs.'] },
        { title: 'Ce qui fait foi', paragraphs: ['Le programme, les prestations comprises, le montant, les modalités de paiement et les conditions d’annulation sont ceux du devis accepté.'] },
      ],
    },
    en: {
      title: 'Disclaimer',
      description: 'Limits of the information, estimates and itineraries presented on the ANABO Roadtrip Madagascar website.',
      intro: 'The website helps you plan your trip. Only the accepted quote commits ANABO Roadtrip Madagascar to an itinerary and an amount.',
      updated: UPDATED.en,
      sections: [
        { title: 'Itineraries and estimates', paragraphs: ['Tour durations vary with the season and road conditions; the estimate shown matches the programme length and current rates. Fuel is included: the tour, any days the vehicle returns empty to Antananarivo and driving during visits. Entrance fees for visits and parks are paid by the traveller.'] },
        { title: 'Roads, weather and safety', paragraphs: ['In Madagascar some tracks become difficult or impassable in the rainy season (November to March). For your safety, your driver-guide may adapt the route or timing; please follow their instructions and those of the authorities and park guides.'] },
        { title: 'Documents, health and insurance', paragraphs: ['You are responsible for checking your passport, visa and recommended vaccinations, and for taking out travel insurance (assistance, repatriation, cancellation). Our travel tips are for guidance only.'] },
        { title: 'Photos and links', paragraphs: ['Photos show places visited on our tours; the landscapes and wildlife you see may differ. Links to other websites (maps, reviews, social media) are the responsibility of their publishers.'] },
        { title: 'What is binding', paragraphs: ['The itinerary, included services, amount, payment terms and cancellation conditions are those of the accepted quote.'] },
      ],
    },
    it: {
      title: 'Avvertenza',
      description: 'Limiti delle informazioni, stime e itinerari presentati sul sito ANABO Roadtrip Madagascar.',
      intro: 'Il sito vi aiuta a preparare il viaggio. Solo il preventivo accettato impegna ANABO Roadtrip Madagascar su un programma e un importo.',
      updated: UPDATED.it,
      sections: [
        { title: 'Programmi e stime', paragraphs: ['La durata dei circuiti varia con la stagione e lo stato delle strade; la stima mostrata corrisponde alla durata del programma e alle tariffe attuali. Il carburante è compreso: circuito, eventuali giorni di rientro a vuoto del veicolo ad Antananarivo e spostamenti durante le visite. I biglietti d’ingresso alle visite e ai parchi sono a carico del viaggiatore.'] },
        { title: 'Strade, meteo e sicurezza', paragraphs: ['In Madagascar alcune piste diventano difficili o impraticabili nella stagione delle piogge (da novembre a marzo). Per la vostra sicurezza l’autista-guida può adattare l’itinerario o gli orari; seguite le sue indicazioni e quelle delle autorità e delle guide dei parchi.'] },
        { title: 'Documenti, salute e assicurazione', paragraphs: ['Spetta a voi verificare passaporto, visto e vaccinazioni consigliate, e stipulare un’assicurazione di viaggio (assistenza, rimpatrio, annullamento). I nostri consigli di viaggio sono indicativi.'] },
        { title: 'Foto e link', paragraphs: ['Le foto mostrano luoghi visitati durante i nostri circuiti; paesaggi e fauna osservati possono essere diversi. I link verso altri siti (mappe, recensioni, social) sono sotto la responsabilità dei rispettivi editori.'] },
        { title: 'Cosa fa fede', paragraphs: ['Programma, servizi compresi, importo, modalità di pagamento e condizioni di cancellazione sono quelli del preventivo accettato.'] },
      ],
    },
  },

  'payment-terms': {
    fr: {
      title: 'Conditions de paiement',
      description: 'Montant, acompte, solde, moyen de paiement et confirmation des voyages ANABO Roadtrip Madagascar.',
      intro: 'Voici comment se calcule et se règle le montant de votre voyage. Les montants exacts figurent dans votre devis et sur votre page de suivi.',
      updated: UPDATED.fr,
      sections: [
        { title: 'Entreprise et coordonnées', paragraphs: ['Prestataire des services décrits dans les présentes conditions :'], items: IDENTITY.fr },
        { title: 'Ce que comprend le montant', paragraphs: ['Le montant correspond à la location du véhicule avec son chauffeur-guide, par jour et par véhicule, indemnité du chauffeur comprise, pour toute la durée du voyage. Lorsque le voyage se termine loin d’Antananarivo, les jours de retour à vide du véhicule sont ajoutés.', 'Le carburant est compris. Il est calculé sur la distance totale du circuit, retour à vide compris, plus 200 km pour les déplacements pendant les visites, avec une consommation de 16 L/100 km.', 'Les droits d’accès aux visites et les entrées de parcs sont à la charge du client. Les hébergements et autres prestations ne sont inclus que s’ils figurent dans le devis.'] },
        { title: 'Estimation et devis', paragraphs: ['L’estimation affichée dans le formulaire est calculée automatiquement à partir de nos tarifs du moment. Nous vous envoyons ensuite un devis détaillé : c’est son montant qui fait foi.'] },
        { title: 'Acompte', paragraphs: ['Un acompte de {deposit} % du montant total du devis confirme la réservation. Il se règle par {method} au {phone}{holder}, en indiquant la référence de votre devis comme motif.'] },
        { title: 'Solde', paragraphs: ['Le solde est réglé selon les modalités indiquées dans le devis accepté. Si le voyage change (dates, circuit, véhicules), un nouveau devis est établi et le montant recalculé.'] },
        { title: 'Confirmation', paragraphs: ['La réservation est définitive à réception de l’acompte : nous vous le confirmons par écrit et votre page de suivi l’indique. L’envoi d’un devis ou d’une demande ne vaut pas réservation.'] },
        { title: 'Frais', paragraphs: ['Les éventuels frais de transfert facturés par votre opérateur ou votre banque restent à votre charge.'] },
        { title: 'Annulation', paragraphs: ['Les règles d’annulation et de remboursement (délai de 15 jours, départ anticipé, remboursement sous 30 jours) sont détaillées sur la page « Annulation et remboursement ».'] },
        { title: 'Problème de paiement', paragraphs: [`Contactez-nous au ${PHONE} ou à ${ID.email} avec votre référence de devis, la preuve et la date du paiement : nous vérifions et vous répondons rapidement.`] },
      ],
    },
    en: {
      title: 'Payment Terms',
      description: 'Amount, deposit, balance, payment method and confirmation for ANABO Roadtrip Madagascar trips.',
      intro: 'Here is how the amount of your trip is calculated and paid. The exact figures are in your quote and on your tracking page.',
      updated: UPDATED.en,
      sections: [
        { title: 'Business and contact details', paragraphs: ['Provider of the services described in these terms:'], items: IDENTITY.en },
        { title: 'What the amount includes', paragraphs: ['The amount covers the rental of the vehicle with its driver-guide, per day and per vehicle, including the driver’s allowance, for the whole trip. When the trip ends far from Antananarivo, the days the vehicle returns empty are added.', 'Fuel is included. It is calculated on the total distance of the tour, empty return included, plus 200 km for driving during visits, at a consumption of 16 L/100 km.', 'Entrance fees for visits and parks are paid by the client. Accommodation and other services are only included if they appear in the quote.'] },
        { title: 'Estimate and quote', paragraphs: ['The estimate shown in the form is calculated automatically from our current rates. We then send you a detailed quote: its amount is the one that applies.'] },
        { title: 'Deposit', paragraphs: ['A deposit of {deposit}% of the total quote confirms the booking. It is paid by {method} to {phone}{holder}, using your quote reference as the payment description.'] },
        { title: 'Balance', paragraphs: ['The balance is paid as stated in the accepted quote. If the trip changes (dates, tour, vehicles), a new quote is issued and the amount recalculated.'] },
        { title: 'Confirmation', paragraphs: ['The booking is final once the deposit is received: we confirm it in writing and your tracking page shows it. Sending a quote or an enquiry is not a booking.'] },
        { title: 'Fees', paragraphs: ['Any transfer fees charged by your operator or bank are your responsibility.'] },
        { title: 'Cancellation', paragraphs: ['Cancellation and refund rules (15-day rule, early departure, refund within 30 days) are set out on the “Cancellation and refund” page.'] },
        { title: 'Payment problem', paragraphs: [`Contact us on ${PHONE} or at ${ID.email} with your quote reference, proof and date of payment: we will check and get back to you quickly.`] },
      ],
    },
    it: {
      title: 'Condizioni di pagamento',
      description: 'Importo, acconto, saldo, metodo di pagamento e conferma dei viaggi ANABO Roadtrip Madagascar.',
      intro: 'Ecco come si calcola e si paga l’importo del vostro viaggio. Gli importi esatti sono nel vostro preventivo e nella vostra pagina di monitoraggio.',
      updated: UPDATED.it,
      sections: [
        { title: 'Impresa e contatti', paragraphs: ['Fornitore dei servizi descritti nelle presenti condizioni:'], items: IDENTITY.it },
        { title: 'Cosa comprende l’importo', paragraphs: ['L’importo copre il noleggio del veicolo con il suo autista-guida, al giorno e per veicolo, indennità dell’autista compresa, per tutta la durata del viaggio. Quando il viaggio termina lontano da Antananarivo, si aggiungono i giorni di rientro a vuoto del veicolo.', 'Il carburante è compreso. È calcolato sulla distanza totale del circuito, rientro a vuoto compreso, più 200 km per gli spostamenti durante le visite, con un consumo di 16 L/100 km.', 'I biglietti d’ingresso alle visite e ai parchi sono a carico del cliente. Alloggi e altri servizi sono inclusi solo se figurano nel preventivo.'] },
        { title: 'Stima e preventivo', paragraphs: ['La stima mostrata nel modulo è calcolata automaticamente con le nostre tariffe attuali. Poi vi inviamo un preventivo dettagliato: fa fede il suo importo.'] },
        { title: 'Acconto', paragraphs: ['Un acconto del {deposit}% dell’importo totale del preventivo conferma la prenotazione. Si paga tramite {method} al numero {phone}{holder}, indicando il riferimento del preventivo come causale.'] },
        { title: 'Saldo', paragraphs: ['Il saldo si paga secondo le modalità indicate nel preventivo accettato. Se il viaggio cambia (date, circuito, veicoli), viene emesso un nuovo preventivo e l’importo è ricalcolato.'] },
        { title: 'Conferma', paragraphs: ['La prenotazione è definitiva al ricevimento dell’acconto: ve lo confermiamo per iscritto e la vostra pagina di monitoraggio lo indica. L’invio di un preventivo o di una richiesta non vale come prenotazione.'] },
        { title: 'Commissioni', paragraphs: ['Le eventuali commissioni di trasferimento applicate dal vostro operatore o dalla vostra banca restano a vostro carico.'] },
        { title: 'Cancellazione', paragraphs: ['Le regole di cancellazione e rimborso (regola dei 15 giorni, partenza anticipata, rimborso entro 30 giorni) sono illustrate nella pagina «Cancellazione e rimborso».'] },
        { title: 'Problema di pagamento', paragraphs: [`Contattateci al ${PHONE} o a ${ID.email} con il riferimento del preventivo, la prova e la data del pagamento: verifichiamo e vi rispondiamo rapidamente.`] },
      ],
    },
  },

  'cookie-preferences': {
    fr: {
      title: 'Préférences de cookies',
      description: 'Choisir, case par case, les contenus facultatifs (avis Tripadvisor, cartes Google Maps, installation, pages hors ligne) sur le site ANABO Roadtrip Madagascar.',
      intro: 'Cochez ce que vous acceptez, puis enregistrez. Votre choix est enregistré sur cet appareil et peut être modifié à tout moment.',
      updated: UPDATED.fr,
      sections: [
        { title: 'Indispensables (toujours actifs)', paragraphs: ['Ils mémorisent votre choix de consentement, votre langue, votre thème et votre saison d’affichage, et les circuits ajoutés à My Way sans connexion (sur cet appareil uniquement), et permettent de sécuriser la connexion et la session My Way. Aucun cookie de mesure d’audience ni de publicité n’est utilisé.'] },
        { title: 'Contenus tiers (facultatifs)', paragraphs: ['Avis Tripadvisor : le bloc d’avis (widget Jotform) n’est chargé que si vous cochez cette case ; Jotform et Tripadvisor peuvent alors déposer leurs propres cookies.', 'Cartes d’itinéraire : la carte Google Maps des circuits n’est chargée que si vous cochez cette case ; Google peut alors déposer ses propres cookies.', 'Sans votre accord, un bouton « Afficher » remplace ces contenus : un clic suffit pour les accepter.'] },
        { title: 'Confort sur cet appareil (facultatif)', paragraphs: ['Proposer l’installation : une carte propose d’installer le site sur l’écran d’accueil.', 'Pages hors ligne : les pages consultées (30 jours au plus) et une page « Pas de connexion internet » sont gardées sur l’appareil pour être relues sans connexion. Rien n’est envoyé à un tiers.'] },
        { title: 'Localisation et notifications', paragraphs: ['Le site ne demande jamais votre position et ne vous envoie aucune notification.'] },
      ],
    },
    en: {
      title: 'Cookie Preferences',
      description: 'Choose, one by one, the optional content (Tripadvisor reviews, Google Maps, installation, offline pages) on the ANABO Roadtrip Madagascar website.',
      intro: 'Tick what you accept, then save. Your choice is saved on this device and can be changed at any time.',
      updated: UPDATED.en,
      sections: [
        { title: 'Essential (always active)', paragraphs: ['They remember your consent choice, language, display theme and season, and the tours added to My Way without signing in (on this device only), and enable secure sign-in and the My Way session. No analytics or advertising cookies are used.'] },
        { title: 'Third-party content (optional)', paragraphs: ['Tripadvisor reviews: the reviews block (Jotform widget) is only loaded if you tick this box; Jotform and Tripadvisor may then set their own cookies.', 'Route maps: the Google Maps map of the tours is only loaded if you tick this box; Google may then set its own cookies.', 'Without your consent, a “Show” button replaces this content: one click is enough to accept it.'] },
        { title: 'Comfort on this device (optional)', paragraphs: ['Offer installation: a card offers to install the site on your home screen.', 'Offline pages: the pages you view (30 days at most) and a “No internet connection” page are kept on the device so you can read them without a connection. Nothing is sent to third parties.'] },
        { title: 'Location and notifications', paragraphs: ['The site never asks for your location and sends you no notifications.'] },
      ],
    },
    it: {
      title: 'Preferenze sui cookie',
      description: 'Scegliete, uno per uno, i contenuti facoltativi (recensioni Tripadvisor, Google Maps, installazione, pagine offline) sul sito ANABO Roadtrip Madagascar.',
      intro: 'Selezionate ciò che accettate, poi salvate. La vostra scelta è salvata su questo dispositivo e potete cambiarla in qualsiasi momento.',
      updated: UPDATED.it,
      sections: [
        { title: 'Indispensabili (sempre attivi)', paragraphs: ['Ricordano la vostra scelta sul consenso, la lingua, il tema e la stagione di visualizzazione, e i circuiti aggiunti a My Way senza accesso (solo su questo dispositivo) e consentono l’accesso sicuro e la sessione My Way. Non usiamo cookie di misurazione del pubblico né pubblicitari.'] },
        { title: 'Contenuti di terze parti (facoltativi)', paragraphs: ['Recensioni Tripadvisor: il blocco delle recensioni (widget Jotform) viene caricato solo se selezioni questa casella; Jotform e Tripadvisor possono allora impostare i propri cookie.', 'Mappe degli itinerari: la mappa Google Maps dei circuiti viene caricata solo se selezioni questa casella; Google può allora impostare i propri cookie.', 'Senza il vostro consenso, un pulsante «Mostra» sostituisce questi contenuti: basta un clic per accettarli.'] },
        { title: 'Comodità su questo dispositivo (facoltativo)', paragraphs: ['Proponi l’installazione: una scheda propone di installare il sito nella schermata iniziale.', 'Pagine offline: le pagine consultate (30 giorni al massimo) e una pagina «Nessuna connessione internet» vengono conservate sul dispositivo per essere rilette senza connessione. Nulla viene inviato a terzi.'] },
        { title: 'Posizione e notifiche', paragraphs: ['Il sito non chiede mai la vostra posizione e non vi invia notifiche.'] },
      ],
    },
  },
}

const HOLDER = {
  fr: (h: string) => ` (titulaire : ${h})`,
  en: (h: string) => ` (account holder: ${h})`,
  it: (h: string) => ` (intestatario: ${h})`,
}

export function getLegalPage(key: LegalPageKey, locale: string, payment?: PaymentValues): LegalPageContent | null {
  if (!Object.prototype.hasOwnProperty.call(CONTENT, key)) return null
  if (!['en', 'fr', 'it'].includes(locale)) return null
  const content = CONTENT[key][locale as Locale]
  if (!payment) return content
  const fill = (text: string) =>
    text
      .replace('{deposit}', String(payment.deposit))
      .replace('{method}', payment.method)
      .replace('{phone}', nbsp(payment.phone))
      .replace('{holder}', payment.holder ? HOLDER[locale as Locale](payment.holder) : '')
  return { ...content, sections: content.sections.map((s) => ({ ...s, paragraphs: s.paragraphs.map(fill) })) }
}
