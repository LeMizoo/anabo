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
    id: 'escapades-quelques-jours',
    date: '2026-12-15',
    href: '/chauffeur-guide#escapades',
    text: {
      fr: { title: 'Il vous reste quelques jours ?', body: 'Avant ou après un circuit : mes escapades de quelques jours vers Mahajanga, les Hauts Plateaux ou Sainte-Marie.', link: 'Voir les escapades' },
      en: { title: 'A few days to spare?', body: 'Before or after a tour: my short trips to Mahajanga, the Highlands or Sainte-Marie.', link: 'See the short trips' },
      it: { title: 'Ti restano ancora alcuni giorni?', body: 'Prima o dopo un circuito: le mie fughe di qualche giorno verso Mahajanga, gli Altopiani o Sainte-Marie.', link: 'Vedi le fughe' },
    },
  },
  {
    id: 'fiche-circuit-claire',
    date: '2026-12-15',
    href: '/tour-ideas',
    text: {
      fr: { title: 'Des fiches de circuits plus claires', body: 'Sur chaque circuit : le prix à partir duquel il est proposé, ce qui est inclus et ce qui ne l’est pas.', link: 'Voir les circuits' },
      en: { title: 'Clearer tour pages', body: 'On every tour: the starting price, what is included and what is not.', link: 'See the tours' },
      it: { title: 'Schede dei circuiti più chiare', body: 'Su ogni circuito: il prezzo di partenza, cosa è incluso e cosa no.', link: 'Vedi i circuiti' },
    },
  },
  {
    id: 'profil-chauffeur-guide',
    date: '2026-12-15',
    href: '/chauffeur-guide',
    text: {
      fr: { title: 'Mon profil de chauffeur-guide', body: 'Mon parcours depuis 2007, mes circuits et les avis de mes voyageurs, réunis sur une page.', link: 'Voir mon profil' },
      en: { title: 'My driver-guide profile', body: 'My background since 2007, my tours and my travellers’ reviews, all on one page.', link: 'See my profile' },
      it: { title: 'Il mio profilo di autista-guida', body: 'Il mio percorso dal 2007, i miei circuiti e le recensioni dei miei viaggiatori, in una sola pagina.', link: 'Vedi il mio profilo' },
    },
  },
  {
    id: 'devis-envies-budget',
    date: '2026-12-15',
    href: '/contact',
    text: {
      fr: { title: 'Vos envies et votre budget', body: 'Dans la demande de devis, indiquez vos centres d’intérêt et votre budget : j’adapte l’itinéraire.', link: 'Demander un devis' },
      en: { title: 'Your interests and budget', body: 'In the quote request, tell me your interests and budget: I adapt the itinerary.', link: 'Request a quote' },
      it: { title: 'I tuoi interessi e il tuo budget', body: 'Nella richiesta di preventivo indica i tuoi interessi e il tuo budget: adatto l’itinerario.', link: 'Richiedi un preventivo' },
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
        title: 'Condividi la tua testimonianza',
        body: 'Hai viaggiato con me e il mio team? Ora puoi raccontare il tuo viaggio dal tuo account My Way.',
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
        body: 'Tous mes circuits se font toute l’année ; sur chacun, je vous décris maintenant le climat selon la saison.',
        link: 'Voir les circuits',
      },
      en: {
        title: 'When to go, tour by tour',
        body: 'All my tours run all year round; on each one, I now describe the climate season by season.',
        link: 'See the tours',
      },
      it: {
        title: 'Quando partire, circuito per circuito',
        body: 'Tutti i miei circuiti si fanno tutto l’anno; su ognuno ora ti descrivo il clima stagione per stagione.',
        link: 'Vedi i circuiti',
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
        body: 'Le pagine che hai già visto restano leggibili senza connessione, se la casella «Pagine offline» è selezionata nelle tue preferenze.',
        link: 'Le mie preferenze',
      },
    },
  },
]
