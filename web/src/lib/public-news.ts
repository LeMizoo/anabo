/**
 * Nouveautés du site public, annoncées aux visiteurs par une petite carte (PublicNews).
 * À chaque nouveauté visible par les visiteurs : ajouter une entrée EN TÊTE de liste (id unique, date du déploiement).
 * Une entrée est annoncée pendant NEWS_DAYS jours après sa date, une seule fois par visiteur.
 * Voix de Vonjy (première personne), tutoiement en italien, aucun fait inventé.
 */
export type PublicNewsLang = 'fr' | 'en' | 'it'

export type PublicNewsItem = {
  id: string
  date: string // AAAA-MM-JJ
  /** Chemin sans la langue, ex. « /compte » ; facultatif */
  href?: string
  text: Record<PublicNewsLang, { title: string; body: string; link?: string }>
}

export const NEWS_DAYS = 45

/** Évènement diffusé à l'ouverture (true) et à la fermeture (false) de la carte, pour la carte d'installation. */
export const PUBLIC_NEWS_EVENT = 'anabo-public-news'

export const PUBLIC_NEWS: PublicNewsItem[] = [
  {
    id: 'devis-vehicule-groupe',
    date: '2026-12-23',
    href: '/contact?circuit=sud-et-rn7',
    text: {
      fr: { title: 'Le bon véhicule pour votre groupe', body: 'Dans la demande de devis, le nombre de véhicules suit le nombre de voyageurs, et je vous signale les véhicules les mieux adaptés aux routes de vos circuits. Vous restez libre de votre choix.', link: 'Essayer' },
      en: { title: 'The right vehicle for your group', body: 'In the quote request, the number of vehicles follows the number of travellers, and I point out the vehicles best suited to the roads of your tours. The choice is always yours.', link: 'Try it' },
      it: { title: 'Il veicolo giusto per il vostro gruppo', body: 'Nella richiesta di preventivo, il numero di veicoli segue il numero di viaggiatori e vi segnalo i veicoli più adatti alle strade dei vostri circuiti. La scelta resta sempre vostra.', link: 'Provate' },
    },
  },
  {
    id: 'demande-devis-etapes',
    date: '2026-12-22',
    href: '/contact?circuit=sud-et-rn7',
    text: {
      fr: { title: 'Une demande de devis plus claire', body: 'Votre circuit, l’estimation de votre voyage et sa durée d’abord, vos coordonnées ensuite : la demande se remplit en étapes numérotées.', link: 'Essayer' },
      en: { title: 'A clearer quote request', body: 'Your tour, your trip estimate and its duration first, your details last: the request now follows numbered steps.', link: 'Try it' },
      it: { title: 'Una richiesta di preventivo più chiara', body: 'Prima il vostro circuito, la stima del viaggio e la sua durata, poi i vostri dati: la richiesta si compila in passaggi numerati.', link: 'Provate' },
    },
  },
  {
    id: 'parcours-sur-mesure-visible',
    date: '2026-12-21',
    href: '/sur-mesure',
    text: {
      fr: { title: 'Le parcours toujours sous les yeux', body: 'Sur la page Sur mesure, le parcours indicatif et ses étapes restent visibles en haut de l’écran pendant que vous remplissez votre demande.', link: 'Voir la page Sur mesure' },
      en: { title: 'Your route always in view', body: 'On the Tailor-made page, the suggested route and its stops stay at the top of the screen while you fill in your request.', link: 'See the Tailor-made page' },
      it: { title: 'Il percorso sempre sotto gli occhi', body: 'Nella pagina Su misura, l’itinerario indicativo e le sue tappe restano in cima allo schermo mentre compilate la vostra richiesta.', link: 'Vedere la pagina Su misura' },
    },
  },
  {
    id: 'icone-accueil',
    date: '2026-12-21',
    href: '/',
    text: {
      fr: { title: 'Retour à l’accueil en un clic', body: 'Une petite maison en haut de chaque page, et une autre en bas, vous ramène à l’accueil, où que vous soyez sur le site.', link: 'Voir l’accueil' },
      en: { title: 'Back to the home page in one click', body: 'A small house at the top of every page, and another at the bottom, takes you back to the home page wherever you are on the site.', link: 'See the home page' },
      it: { title: 'Tornate alla home con un clic', body: 'Una piccola casa in cima a ogni pagina, e un’altra in fondo, vi riporta alla home ovunque vi troviate sul sito.', link: 'Vedere la home' },
    },
  },
  {
    id: 'slider-accueil-categories',
    date: '2026-12-18',
    href: '/',
    text: {
      fr: { title: 'Les circuits par catégorie dès l’accueil', body: 'Sur la page d’accueil, chaque photo de « Nos idées de circuits à Madagascar » indique sa catégorie : Classic tours, Beyond the classic ou Short escapes, escapades comprises. Faites glisser les photos du doigt ou utilisez les flèches.', link: 'Voir l’accueil' },
      en: { title: 'Tours by category, right from the home page', body: 'On the home page, each photo of our tour ideas now shows its category: Classic tours, Beyond the classic or Short escapes, escapes included. Swipe the photos or use the arrows.', link: 'See the home page' },
      it: { title: 'I circuiti per categoria, già dalla home', body: 'Nella home, ogni foto delle nostre idee di viaggio indica ora la sua categoria: Classic tours, Beyond the classic o Short escapes, escapades comprese. Scorrete le foto con il dito o usate le frecce.', link: 'Vedere la home' },
    },
  },
  {
    id: 'avis-tripadvisor',
    date: '2026-12-18',
    href: '/chauffeur-guide#avis-voyageurs',
    text: {
      fr: { title: 'Invités au départ, amis à la fin !', body: 'Les avis de mes voyageurs sur Tripadvisor sont maintenant à un clic, en bas de chaque page.', link: 'Voir les avis' },
      en: { title: 'Guests at the start, friends at the end!', body: 'My travellers’ reviews on Tripadvisor are now one click away, at the bottom of every page.', link: 'See the reviews' },
      it: { title: 'Ospiti alla partenza, amici all’arrivo!', body: 'Le recensioni dei miei viaggiatori su Tripadvisor sono ora a un clic, in fondo a ogni pagina.', link: 'Vedere le recensioni' },
    },
  },
  {
    id: 'voyage-sur-mesure-combiner',
    date: '2026-12-18',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Composez votre voyage', body: 'Aucun circuit ne vous correspond tout à fait ? Dans le voyage sur mesure, choisissez vos régions et vos envies, combinez plusieurs circuits, et indiquez-moi les étapes à garder ou à ajouter.', link: 'Voir les circuits' },
      en: { title: 'Build your own trip', body: 'None of the tours quite fits? In the tailor-made trip, choose your regions and interests, combine several tours, and tell me which stops to keep or add.', link: 'See the tours' },
      it: { title: 'Componete il vostro viaggio', body: 'Nessun circuito vi corrisponde del tutto? Nel viaggio su misura, scegliete le regioni e i vostri interessi, combinate più circuiti e indicatemi le tappe da tenere o da aggiungere.', link: 'Vedere i circuiti' },
    },
  },
  {
    id: 'fiche-circuit-pdf',
    date: '2026-12-17',
    href: '/tour-ideas',
    text: {
      fr: { title: 'La fiche PDF de chaque circuit', body: 'Sur chaque circuit, « Fiche du circuit (PDF) » vous donne l’essentiel à garder ou à partager : programme jour par jour, durée, saison, parcs et détail du prix. Elle est réservée aux voyageurs qui nous ont écrit : saisissez la référence de votre demande (AR-…) ou connectez-vous à My Way avec Google.', link: 'Voir les circuits' },
      en: { title: 'A PDF sheet for every tour', body: 'On every tour, “Tour sheet (PDF)” gives you the essentials to keep or share: day-by-day programme, duration, season, parks and price breakdown. It is for travellers who have written to us: enter your request reference (AR-…) or sign in to My Way with Google.', link: 'See the tours' },
      it: { title: 'La scheda PDF di ogni circuito', body: 'Su ogni circuito, «Scheda del circuito (PDF)» vi offre l’essenziale da conservare o condividere: programma giorno per giorno, durata, stagione, parchi e dettaglio del prezzo. È riservata ai viaggiatori che ci hanno scritto: inserite il riferimento della vostra richiesta (AR-…) oppure accedete a My Way con Google.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'detail-du-prix',
    date: '2026-12-17',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Le détail de chaque prix', body: 'Sur chaque circuit et dans votre demande de devis, « Détail du prix » montre tout, ligne par ligne : location, indemnité du chauffeur-guide, jours de retour à vide et carburant (circuit, retour et 200 km pour les visites). Aucune surprise.', link: 'Voir les circuits' },
      en: { title: 'Every price, in detail', body: 'On every tour and in your quote request, “Price breakdown” shows everything, line by line: rental, driver-guide allowance, empty-return days and fuel (touring, return and 200 km for visits). No surprises.', link: 'See the tours' },
      it: { title: 'Il dettaglio di ogni prezzo', body: 'Su ogni circuito e nella vostra richiesta di preventivo, «Dettaglio del prezzo» mostra tutto, voce per voce: noleggio, indennità dell’autista-guida, giorni di rientro a vuoto e carburante (circuito, rientro e 200 km per le visite). Nessuna sorpresa.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'mot-de-vonjy-devis',
    date: '2026-12-17',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Un mot de moi dans votre demande', body: 'En ouvrant la demande de devis, vous me voyez désormais avec un petit mot : moi et mon équipe lisons chaque demande avec attention. Les confirmations par e-mail sont aussi signées de ma main.', link: 'Voir les circuits' },
      en: { title: 'A word from me in your request', body: 'When you open the quote request, you now see me with a short note: my team and I read every request carefully. Confirmation e-mails are now signed by me too.', link: 'See the tours' },
      it: { title: 'Una parola da parte mia nella vostra richiesta', body: 'Aprendo la richiesta di preventivo, ora mi vedete con un breve messaggio: io e il mio team leggiamo con attenzione ogni richiesta. Anche le e-mail di conferma sono firmate da me.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'escapades-groupe',
    date: '2026-12-17',
    href: '/tour-ideas#escapades',
    text: {
      fr: { title: 'Short escapes', body: 'Votre circuit est terminé et il vous reste quelques jours ? J’ai spécialement créé des « Short escapes » pour vous, que vous ayez voyagé avec moi ou avec une autre agence.', link: 'Voir les Short escapes' },
      en: { title: 'Short escapes', body: 'Your tour is over and you still have a few days? I have specially created Short escapes for you, whether you travelled with me or with another agency.', link: 'See the Short escapes' },
      it: { title: 'Short escapes', body: 'Il vostro circuito è finito e vi restano ancora alcuni giorni? Ho creato apposta delle «Short escapes» per voi, che abbiate viaggiato con me o con un’altra agenzia.', link: 'Scoprite le Short escapes' },
    },
  },
  {
    id: 'nouveaux-circuits-bientot',
    date: '2026-12-17',
    href: '/tour-ideas#beyond-the-classic',
    text: {
      fr: { title: 'Bientôt : 4 nouveaux circuits', body: 'Sud sauvage, Andringitra et le Pic Boby, l’extrême Sud-Est, la baie de Baly et Namoroka : je prépare leur programme, et vous pouvez déjà me demander un devis.', link: 'Découvrir Beyond the classic' },
      en: { title: 'Coming soon: 4 new tours', body: 'Southern Wilderness, Andringitra and Pic Boby, the hidden Southeast, Baly Bay and Namoroka: I am preparing their programmes, and you can already ask me for a quote.', link: 'Discover Beyond the classic' },
      it: { title: 'Prossimamente: 4 nuovi circuiti', body: 'Sud selvaggio, Andringitra e il Pic Boby, l’estremo Sud-Est, la baia di Baly e Namoroka: sto preparando i loro programmi, e potete già chiedermi un preventivo.', link: 'Scopri Beyond the classic' },
    },
  },
  {
    id: 'circuits-classiques-et-au-dela',
    date: '2026-12-16',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Classic tours et Beyond the classic', body: 'Mes circuits sont maintenant rangés en deux familles : les grands classiques de Madagascar (Classic tours), puis les voyages qui sortent des sentiers battus (Beyond the classic), avec mes escapades de quelques jours.', link: 'Voir les circuits' },
      en: { title: 'Classic tours and Beyond the classic', body: 'My tours are now arranged in two families: the great Madagascar classics, then the journeys off the beaten track, with my short escapes of a few days.', link: 'See the tours' },
      it: { title: 'Classic tours e Beyond the classic', body: 'I miei circuiti sono ora divisi in due famiglie: i grandi classici del Madagascar (Classic tours), poi i viaggi fuori dai sentieri battuti (Beyond the classic), con le mie fughe di qualche giorno.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'parcs-nationaux-mnp',
    date: '2026-12-16',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Les parcs nationaux de chaque circuit', body: 'Sur chaque fiche circuit, retrouvez les parcs nationaux traversés, leurs chiffres clés et un lien vers leur page officielle Madagascar National Parks.', link: 'Voir les circuits' },
      en: { title: 'The national parks of each tour', body: 'On each tour page, find the national parks along the way, their key figures and a link to their official Madagascar National Parks page.', link: 'See the tours' },
      it: { title: 'I parchi nazionali di ogni circuito', body: 'In ogni scheda circuito trovi i parchi nazionali attraversati, i loro dati principali e un link alla loro pagina ufficiale di Madagascar National Parks.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'saison-verte-sans-saison-morte',
    date: '2026-12-16',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Pas de saison morte', body: 'Pour chaque circuit, je vous indique sa période idéale et ses atouts en saison verte, de novembre à mars.', link: 'Voir les circuits' },
      en: { title: 'No off-season', body: 'For each tour, I show you its ideal period and its highlights in the green season, from November to March.', link: 'See the tours' },
      it: { title: 'Nessuna bassa stagione', body: 'Per ogni circuito vi indico il periodo ideale e i suoi punti di forza nella stagione verde, da novembre a marzo.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'appelez-moi-ecrivez-moi',
    date: '2026-12-15',
    href: '/contact',
    text: {
      fr: { title: 'Appelez-moi ou écrivez-moi', body: 'À côté de chaque « Demander un devis », un geste suffit pour m’appeler ou m’écrire. Le devis est toujours gratuit.', link: 'Demander un devis' },
      en: { title: 'Call me or write to me', body: 'Next to every “Request a quote”, one tap is enough to call me or write to me. Quotes are always free.', link: 'Request a quote' },
      it: { title: 'Chiamatemi o scrivetemi', body: 'Accanto a ogni «Richiedete un preventivo», basta un gesto per chiamarmi o scrivermi. Il preventivo è sempre gratuito.', link: 'Richiedete un preventivo' },
    },
  },
  {
    id: 'escapades-quelques-jours',
    date: '2026-12-15',
    href: '/chauffeur-guide#escapades',
    text: {
      fr: { title: 'Il vous reste quelques jours ?', body: 'Avant ou après un circuit : mes escapades de quelques jours vers Mahajanga, les Hauts Plateaux ou Sainte-Marie.', link: 'Voir les escapades' },
      en: { title: 'A few days to spare?', body: 'Before or after a tour: my short trips to Mahajanga, the Highlands or Sainte-Marie.', link: 'See the short trips' },
      it: { title: 'Ti restano ancora alcuni giorni?', body: 'Prima o dopo un circuito: le mie fughe di qualche giorno verso Mahajanga, gli Altopiani o Sainte-Marie.', link: 'Scoprite le fughe' },
    },
  },
  {
    id: 'fiche-circuit-claire',
    date: '2026-12-15',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Des fiches de circuits plus claires', body: 'Sur chaque circuit : le prix à partir duquel il est proposé, ce qui est inclus et ce qui ne l’est pas.', link: 'Voir les circuits' },
      en: { title: 'Clearer tour pages', body: 'On every tour: the starting price, what is included and what is not.', link: 'See the tours' },
      it: { title: 'Schede dei circuiti più chiare', body: 'Su ogni circuito: il prezzo di partenza, cosa è incluso e cosa no.', link: 'Scoprite i circuiti' },
    },
  },
  {
    id: 'profil-chauffeur-guide',
    date: '2026-12-15',
    href: '/chauffeur-guide',
    text: {
      fr: { title: 'Mon profil de chauffeur-guide', body: 'Mon parcours depuis 2007, mes circuits et les avis de mes voyageurs, réunis sur une page.', link: 'Voir mon profil' },
      en: { title: 'My driver-guide profile', body: 'My background since 2007, my tours and my travellers’ reviews, all on one page.', link: 'See my profile' },
      it: { title: 'Il mio profilo di autista-guida', body: 'Il mio percorso dal 2007, i miei circuiti e le recensioni dei miei viaggiatori, in una sola pagina.', link: 'Scoprite il mio profilo' },
    },
  },
  {
    id: 'devis-envies-budget',
    date: '2026-12-15',
    href: '/contact',
    text: {
      fr: { title: 'Vos envies et votre budget', body: 'Dans la demande de devis, indiquez vos centres d’intérêt et votre budget : j’adapte l’itinéraire.', link: 'Demander un devis' },
      en: { title: 'Your interests and budget', body: 'In the quote request, tell me your interests and budget: I adapt the itinerary.', link: 'Request a quote' },
      it: { title: 'I vostri interessi e il vostro budget', body: 'Nella richiesta di preventivo indicate i vostri interessi e il vostro budget: adatto l’itinerario.', link: 'Richiedete un preventivo' },
    },
  },
  {
    id: 'temoignages-clients',
    date: '2026-12-15',
    href: '/compte',
    text: {
      fr: {
        title: 'Partagez votre témoignage',
        body: 'Vous avez voyagé avec moi et mon équipe ? Depuis votre compte My Way, vous pouvez maintenant raconter votre voyage.',
        link: 'Mon compte',
      },
      en: {
        title: 'Share your testimonial',
        body: 'Have you travelled with my team and me? You can now tell your story from your My Way account.',
        link: 'My account',
      },
      it: {
        title: 'Condividete la vostra testimonianza',
        body: 'Avete viaggiato con me e il mio team? Ora potete raccontare il vostro viaggio dal vostro account My Way.',
        link: 'Il mio account',
      },
    },
  },
  {
    id: 'meilleure-saison',
    date: '2026-12-15',
    href: '/tour-ideas',
    text: {
      fr: {
        title: 'Quand partir, circuit par circuit',
        body: 'Tous mes circuits peuvent se faire toute l’année ; je vous indique maintenant pour chacun la période idéale.',
        link: 'Voir les circuits',
      },
      en: {
        title: 'When to go, tour by tour',
        body: 'All my tours can be done all year round; for each one, I now show you the ideal period.',
        link: 'See the tours',
      },
      it: {
        title: 'Quando partire, circuito per circuito',
        body: 'Tutti i miei circuiti si possono fare tutto l’anno; per ognuno ora vi indico il periodo ideale.',
        link: 'Scoprite i circuiti',
      },
    },
  },
  {
    id: 'pages-hors-ligne',
    date: '2026-12-15',
    href: '/cookie-preferences',
    text: {
      fr: {
        title: 'Pages lisibles hors ligne',
        body: 'Les pages déjà consultées restent lisibles sans connexion, si la case « Pages hors ligne » est cochée dans vos préférences.',
        link: 'Mes préférences',
      },
      en: {
        title: 'Pages readable offline',
        body: 'Pages you have already viewed stay readable without a connection, if “Offline pages” is ticked in your preferences.',
        link: 'My preferences',
      },
      it: {
        title: 'Pagine leggibili offline',
        body: 'Le pagine che avete già visto restano leggibili senza connessione, se la casella «Pagine offline» è selezionata nelle vostre preferenze.',
        link: 'Le mie preferenze',
      },
    },
  },
]

/**
 * Conseils de Vonjy (même carte que les nouveautés) : inciter à demander un devis, toujours gratuit.
 * Affichés seulement s'il n'y a pas de nouveauté à annoncer, une fois par visite au plus et pas plus d'une fois tous les
 * TIP_DAYS jours ; adaptés à la page (circuit, idées de circuits, profil), sinon un conseil général, à tour de rôle.
 * Seulement des faits du site (devis gratuit, aucun paiement à ce stade, montant affiché dans le formulaire…).
 */
export type PublicTipContext = 'circuit' | 'tour-ideas' | 'profile' | 'any'
export type PublicTip = {
  id: string
  context: PublicTipContext
  /** Chemin sans la langue ; « {slug} » est remplacé par le circuit de la page */
  href: string
  text: Record<PublicNewsLang, { title: string; body: string; link: string }>
}

export const TIP_DAYS = 2

export const PUBLIC_TIPS: PublicTip[] = [
  {
    id: 'circuit-devis',
    context: 'circuit',
    href: '/contact?circuit={slug}',
    text: {
      fr: { title: 'Ce circuit vous plaît ?', body: 'Demandez votre devis : il est gratuit, sans aucun paiement à ce stade, et je l’adapte à vos dates et à votre rythme.', link: 'Demander mon devis gratuit' },
      en: { title: 'Like this tour?', body: 'Ask for your quote: it is free, with no payment at this stage, and I adapt it to your dates and pace.', link: 'Get my free quote' },
      it: { title: 'Ti piace questo circuito?', body: 'Chiedete il vostro preventivo: è gratuito, senza alcun pagamento in questa fase, e lo adatto alle vostre date e ai vostri ritmi.', link: 'Chiedete il preventivo gratuito' },
    },
  },
  {
    id: 'combiner-circuits',
    context: 'tour-ideas',
    href: '/contact',
    text: {
      fr: { title: 'Envie de combiner plusieurs circuits ?', body: 'Dans la demande de devis, ajoutez un ou plusieurs circuits : le montant estimé s’affiche aussitôt. Le devis reste gratuit.', link: 'Composer mon voyage' },
      en: { title: 'Want to combine several tours?', body: 'In the quote request, add one or more tours: the estimated amount appears right away. The quote is still free.', link: 'Build my trip' },
      it: { title: 'Vuoi combinare più circuiti?', body: 'Nella richiesta di preventivo aggiungete uno o più circuiti: l’importo stimato appare subito. Il preventivo resta gratuito.', link: 'Componi il mio viaggio' },
    },
  },
  {
    id: 'escapades-devis',
    context: 'profile',
    href: '/chauffeur-guide#escapades',
    text: {
      fr: { title: 'Quelques jours de plus ?', body: 'Ajoutez une escapade avant ou après votre circuit : demandez-la dans votre devis, toujours gratuit.', link: 'Voir les escapades' },
      en: { title: 'A few more days?', body: 'Add a short trip before or after your tour: ask for it in your quote, always free.', link: 'See the short trips' },
      it: { title: 'Qualche giorno in più?', body: 'Aggiungete una fuga prima o dopo il vostro circuito: chiedetela nel vostro preventivo, sempre gratuito.', link: 'Scoprite le fughe' },
    },
  },
  {
    id: 'devis-gratuit',
    context: 'any',
    href: '/contact',
    text: {
      fr: { title: 'Votre devis est gratuit', body: 'Indiquez vos dates, vos envies et votre budget : je vous prépare un devis personnalisé, sans aucun paiement à ce stade.', link: 'Demander mon devis gratuit' },
      en: { title: 'Your quote is free', body: 'Tell me your dates, interests and budget: I prepare a personalised quote, with no payment at this stage.', link: 'Get my free quote' },
      it: { title: 'Il vostro preventivo è gratuito', body: 'Indicatemi le vostre date, i vostri interessi e il vostro budget: vi preparo un preventivo su misura, senza alcun pagamento in questa fase.', link: 'Chiedete il preventivo gratuito' },
    },
  },
  {
    id: 'sur-mesure',
    context: 'any',
    href: '/sur-mesure',
    text: {
      fr: { title: 'Un voyage rien que pour vous', body: 'Choisissez les régions et les expériences qui vous font envie : je compose votre itinéraire sur mesure. Le devis est gratuit.', link: 'Créer mon voyage sur mesure' },
      en: { title: 'A trip just for you', body: 'Choose the regions and experiences you like: I put together your tailor-made itinerary. The quote is free.', link: 'Create my tailor-made trip' },
      it: { title: 'Un viaggio solo per voi', body: 'Scegliete le regioni e le esperienze che vi piacciono: compongo il vostro itinerario su misura. Il preventivo è gratuito.', link: 'Crea il mio viaggio su misura' },
    },
  },
  {
    id: 'prix-immediat',
    context: 'any',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Le prix, tout de suite', body: 'Sur chaque circuit, le prix « à partir de » et ce qui est inclus sont indiqués. Le devis détaillé, lui, est gratuit.', link: 'Voir les circuits' },
      en: { title: 'The price, right away', body: 'Every tour shows its starting price and what is included. The detailed quote is free.', link: 'See the tours' },
      it: { title: 'Il prezzo, subito', body: 'Ogni circuito indica il prezzo di partenza e cosa è incluso. Il preventivo dettagliato è gratuito.', link: 'Scoprite i circuiti' },
    },
  },
]
