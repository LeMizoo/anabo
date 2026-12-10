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
    subject: (ref: string) => `Il tuo viaggio in Madagascar: qualche dettaglio (Rif: ${ref})`,
    hello: (name: string) => `Ciao ${name},`,
    intro: (circuit: string | null) => `ti ricontatto per la tua richiesta${circuit ? ` per «${circuit}»` : ''}. Per permettere a me e al mio team di prepararti un preventivo preciso, mi mancano ancora:`,
    date: 'la tua data di partenza, anche indicativa;',
    duration: 'la durata del viaggio desiderata o la data di ritorno;',
    circuit: 'il circuito o le regioni che ti interessano;',
    travellers: (who: string) => `la conferma del numero di viaggiatori (attualmente: ${who}).`,
    adults: (n: number) => `${n} adult${n > 1 ? 'i' : 'o'}`,
    children: (n: number) => `${n} bambin${n > 1 ? 'i' : 'o'}`,
    and: ' e ',
    outro: 'Ti basta rispondere a questa e-mail o scrivermi su WhatsApp. Senza tue notizie, considererò il tuo progetto rimandato; potrai naturalmente ricontattarmi in qualsiasi momento.',
    outroChat: 'Ti basta rispondere a questo messaggio. Senza tue notizie, considererò il tuo progetto rimandato; potrai naturalmente ricontattarmi in qualsiasi momento.',
    link: 'Vedi la mia richiesta',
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
