/**
 * Message de relance d'une demande incomplète, rédigé à partir de ce qui manque dans la demande.
 * Utilisé pour l'e-mail automatique (règle « sans nouvelles ») et le message WhatsApp pré-rempli de « À relancer ».
 * C'est Vonjy qui parle (« mon équipe et moi ») ; tutoiement en italien.
 */

export type FollowUpLang = 'fr' | 'en' | 'it'

export type FollowUpQuote = {
  reference: string
  firstName: string
  locale?: string | null
  circuitSlug?: string | null
  circuitTitle?: string | null
  serviceType?: string | null
  startDate?: Date | null
  endDate?: Date | null
  selectedDurationDays?: number | null
  adults: number
  children: number
}

const T = {
  fr: {
    subject: (ref: string) => `Votre voyage à Madagascar : quelques précisions (Réf : ${ref})`,
    hello: (name: string) => `Bonjour ${name},`,
    intro: (circuit: string | null) => `Je reviens vers vous au sujet de votre demande${circuit ? ` pour « ${circuit} »` : ''}. Pour que mon équipe et moi puissions vous préparer un devis précis, il me manque encore :`,
    date: 'votre date de départ, même approximative ;',
    duration: 'la durée souhaitée du voyage ou votre date de retour ;',
    circuit: 'le circuit ou les régions qui vous intéressent ;',
    travellers: (who: string) => `la confirmation du nombre de voyageurs (actuellement : ${who}).`,
    adults: (n: number) => `${n} adulte${n > 1 ? 's' : ''}`,
    children: (n: number) => `${n} enfant${n > 1 ? 's' : ''}`,
    and: ' et ',
    outro: 'Il vous suffit de répondre à cet e-mail ou de m’écrire sur WhatsApp. Sans nouvelles de votre part, je considérerai que votre projet est reporté ; vous pourrez bien sûr me recontacter à tout moment.',
    outroChat: 'Il vous suffit de me répondre ici. Sans nouvelles de votre part, je considérerai que votre projet est reporté ; vous pourrez bien sûr me recontacter à tout moment.',
    link: 'Voir ma demande',
    bye: 'À bientôt,',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
  en: {
    subject: (ref: string) => `Your trip to Madagascar: a few details (Ref: ${ref})`,
    hello: (name: string) => `Hello ${name},`,
    intro: (circuit: string | null) => `I am following up on your request${circuit ? ` for “${circuit}”` : ''}. So that my team and I can prepare an accurate quote, I still need:`,
    date: 'your departure date, even an approximate one;',
    duration: 'how long you would like to travel, or your return date;',
    circuit: 'the tour or the regions you are interested in;',
    travellers: (who: string) => `confirmation of the number of travellers (currently: ${who}).`,
    adults: (n: number) => `${n} adult${n > 1 ? 's' : ''}`,
    children: (n: number) => `${n} child${n > 1 ? 'ren' : ''}`,
    and: ' and ',
    outro: 'Simply reply to this e-mail or write to me on WhatsApp. If I do not hear from you, I will assume your plans are on hold; you are of course welcome to get back to me at any time.',
    outroChat: 'Simply reply to this message. If I do not hear from you, I will assume your plans are on hold; you are of course welcome to get back to me at any time.',
    link: 'View my request',
    bye: 'See you soon,',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
  it: {
    subject: (ref: string) => `Il vostro viaggio in Madagascar: qualche dettaglio (Rif: ${ref})`,
    hello: (name: string) => `Buongiorno ${name},`,
    intro: (circuit: string | null) => `vi ricontatto per la vostra richiesta${circuit ? ` per «${circuit}»` : ''}. Per permettere a me e al mio team di prepararvi un preventivo preciso, mi mancano ancora:`,
    date: 'la vostra data di partenza, anche indicativa;',
    duration: 'la durata del viaggio desiderata o la data di ritorno;',
    circuit: 'il circuito o le regioni che vi interessano;',
    travellers: (who: string) => `la conferma del numero di viaggiatori (attualmente: ${who}).`,
    adults: (n: number) => `${n} adult${n > 1 ? 'i' : 'o'}`,
    children: (n: number) => `${n} bambin${n > 1 ? 'i' : 'o'}`,
    and: ' e ',
    outro: 'Vi basta rispondere a questa e-mail o scrivermi su WhatsApp. Senza vostre notizie, considererò il vostro progetto rimandato; potrete naturalmente ricontattarmi in qualsiasi momento.',
    outroChat: 'Vi basta rispondere a questo messaggio. Senza vostre notizie, considererò il vostro progetto rimandato; potrete naturalmente ricontattarmi in qualsiasi momento.',
    link: 'Vedete la vostra richiesta',
    bye: 'A presto,',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
} as const

export const followUpLang = (locale?: string | null): FollowUpLang => (locale === 'en' || locale === 'it' ? locale : 'fr')

/** Informations manquantes (libellés pour l'équipe, en français). */
export function missingFollowUpInfo(q: FollowUpQuote): string[] {
  const missing: string[] = []
  if (!q.startDate) missing.push('date de départ')
  if (!q.endDate && !q.selectedDurationDays && !q.circuitSlug) missing.push('durée')
  if (!q.circuitSlug && !q.circuitTitle && q.serviceType !== 'TRANSFERT') missing.push('circuit ou régions')
  return missing
}

export function buildFollowUpMessage(q: FollowUpQuote) {
  const lang = followUpLang(q.locale)
  const t = T[lang]
  const items: string[] = []
  if (!q.startDate) items.push(t.date)
  if (!q.endDate && !q.selectedDurationDays && !q.circuitSlug) items.push(t.duration)
  if (!q.circuitSlug && !q.circuitTitle && q.serviceType !== 'TRANSFERT') items.push(t.circuit)
  const who = [t.adults(Math.max(1, q.adults)), q.children > 0 ? t.children(q.children) : ''].filter(Boolean).join(t.and)
  items.push(t.travellers(who))
  const name = q.firstName.trim()
  return {
    lang,
    subject: t.subject(q.reference),
    hello: t.hello(name),
    intro: t.intro(q.circuitTitle?.trim() || null),
    items,
    outro: t.outro,
    link: t.link,
    bye: t.bye,
    sign: t.sign,
    /** Version texte, pour WhatsApp */
    text: [t.hello(name), '', t.intro(q.circuitTitle?.trim() || null), ...items.map((i) => `• ${i}`), '', t.outroChat, '', t.bye, t.sign].join('\n'),
  }
}

/** Lettre de remerciement envoyée automatiquement le lendemain du retour (voyage « Terminé »). */
const THANKS = {
  fr: {
    subject: (ref: string) => `Merci pour ce voyage à Madagascar ! (Réf : ${ref})`,
    hello: (name: string) => `Bonjour ${name},`,
    lines: (circuit: string | null) => [
      `Votre voyage${circuit ? ` « ${circuit} »` : ''} vient de se terminer. Mon équipe et moi tenons à vous remercier chaleureusement de nous avoir fait confiance pour vous faire découvrir Madagascar.`,
      'J’espère que vous gardez de beaux souvenirs de la route, des paysages et des rencontres.',
      'Votre avis compte beaucoup pour moi : n’hésitez pas à répondre à cet e-mail pour me dire ce que vous avez aimé, ou ce que je pourrais améliorer. Et si vos proches rêvent de Madagascar, je serai heureux de les accueillir à leur tour.',
    ],
    bye: 'Misaotra betsaka (merci beaucoup, en malgache) et à bientôt, j’espère !',
    testimonial: 'Si vous le souhaitez, vous pouvez aussi laisser un témoignage depuis votre espace « Mes voyages », en vous connectant avec Google à l’adresse de cet e-mail. Je le relirai avant de le publier sur le site.',
    testimonialLink: 'Laisser mon témoignage',
  },
  en: {
    subject: (ref: string) => `Thank you for travelling in Madagascar! (Ref: ${ref})`,
    hello: (name: string) => `Hello ${name},`,
    lines: (circuit: string | null) => [
      `Your trip${circuit ? ` “${circuit}”` : ''} has just come to an end. My team and I would like to thank you warmly for trusting us to show you Madagascar.`,
      'I hope you keep wonderful memories of the road, the landscapes and the people you met.',
      'Your opinion means a lot to me: feel free to reply to this e-mail and tell me what you enjoyed, or what I could improve. And if your friends and family dream of Madagascar, I will be happy to welcome them too.',
    ],
    bye: 'Misaotra betsaka (thank you very much, in Malagasy) and I hope to see you again!',
    testimonial: 'If you wish, you can also leave a testimonial from your “My trips” page, by signing in with Google using the address of this e-mail. I will read it before publishing it on the website.',
    testimonialLink: 'Leave my testimonial',
  },
  it: {
    subject: (ref: string) => `Grazie per questo viaggio in Madagascar! (Rif: ${ref})`,
    hello: (name: string) => `Buongiorno ${name},`,
    lines: (circuit: string | null) => [
      `il vostro viaggio${circuit ? ` «${circuit}»` : ''} si è appena concluso. Io e il mio team vi ringraziamo di cuore per averci dato fiducia nel farvi scoprire il Madagascar.`,
      'Spero che conserviate bei ricordi della strada, dei paesaggi e degli incontri.',
      'La vostra opinione conta molto per me: rispondete pure a questa e-mail per dirmi cosa vi è piaciuto, o cosa potrei migliorare. E se i vostri cari sognano il Madagascar, sarò felice di accoglierli a loro volta.',
    ],
    bye: 'Misaotra betsaka (grazie mille, in malgascio) e spero a presto!',
    testimonial: 'Se lo desiderate, potete anche lasciare una testimonianza dalla vostra pagina «I miei viaggi», accedendo con Google all’indirizzo di questa e-mail. La leggerò prima di pubblicarla sul sito.',
    testimonialLink: 'Lasciate la vostra testimonianza',
  },
} as const

export function buildThankYouMessage(q: { reference: string; firstName: string; locale?: string | null; circuitTitle?: string | null }) {
  const lang = followUpLang(q.locale)
  const t = THANKS[lang]
  return { lang, subject: t.subject(q.reference), hello: t.hello(q.firstName.trim()), lines: t.lines(q.circuitTitle?.trim() || null), testimonial: t.testimonial, testimonialLink: t.testimonialLink, bye: t.bye, sign: 'Vonjy, ANABO Roadtrip Madagascar' }
}
