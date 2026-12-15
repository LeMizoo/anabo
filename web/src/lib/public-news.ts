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
        title: 'La meilleure saison de chaque circuit',
        body: 'Sur chaque idée de circuit, je vous indique la saison où je le conseille : saison sèche, saison des pluies ou toute l’année.',
        link: 'Voir les circuits',
      },
      en: {
        title: 'The best season for each tour',
        body: 'On every tour idea, I now show the season I recommend: dry season, rainy season or all year round.',
        link: 'See the tours',
      },
      it: {
        title: 'La stagione migliore per ogni circuito',
        body: 'Su ogni idea di circuito ti indico la stagione che consiglio: stagione secca, stagione delle piogge o tutto l’anno.',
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
