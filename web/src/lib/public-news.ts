/**
 * Carte « Salama » du site public (PublicNews) : accueil de Vonjy et un conseil adapté à la page.
 * Titre et phrase d'accueil dans Textes du site (publicNewsUi), conseils ci-dessous.
 * Voix de Vonjy (première personne), tutoiement pour tout nouveau texte (FR/EN/IT), aucun fait inventé.
 */
export type PublicNewsLang = 'fr' | 'en' | 'it'

/** Évènement diffusé à l'ouverture (true) et à la fermeture (false) de la carte, pour la carte d'installation. */
export const PUBLIC_NEWS_EVENT = 'anabo-public-news'

/**
 * Conseils de Vonjy, sous l'accueil « Salama » : inciter à demander un devis, toujours gratuit.
 * Une carte par visite au plus et pas plus d'une fois tous les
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
      fr: { title: 'Ce circuit vous plaît ?', body: 'Demandez votre devis : il est gratuit, sans aucun paiement à ce stade, et je l’adapte à vos dates et à votre rythme.', link: 'Réserver mon voyage' },
      en: { title: 'Like this tour?', body: 'Ask for your quote: it is free, with no payment at this stage, and I adapt it to your dates and pace.', link: 'Book my trip' },
      it: { title: 'Ti piace questo circuito?', body: 'Chiedete il vostro preventivo: è gratuito, senza alcun pagamento in questa fase, e lo adatto alle vostre date e ai vostri ritmi.', link: 'Prenota il mio viaggio' },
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
      fr: { title: 'Votre devis est gratuit', body: 'Indiquez vos dates, vos envies et votre budget : je vous prépare un devis personnalisé, sans aucun paiement à ce stade.', link: 'Réserver mon voyage' },
      en: { title: 'Your quote is free', body: 'Tell me your dates, interests and budget: I prepare a personalised quote, with no payment at this stage.', link: 'Book my trip' },
      it: { title: 'Il vostro preventivo è gratuito', body: 'Indicatemi le vostre date, i vostri interessi e il vostro budget: vi preparo un preventivo su misura, senza alcun pagamento in questa fase.', link: 'Prenota il mio viaggio' },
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
