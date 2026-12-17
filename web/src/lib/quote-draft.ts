import { depositAmount, formatAmount } from '@/lib/payment-settings'
import { formatTripDate } from '@/lib/datetime'

/**
 * Brouillon du texte du devis, préparé par la plateforme dans la langue du client (FR / EN / IT).
 * Uniquement des faits connus de la fiche (aucun prix ni service inventé) ; Vonjy parle à la première personne.
 * Il se réécrit à chaque changement de la fiche tant que l'équipe ne l'a pas modifié ; il est enregistré
 * (figé) à l'envoi du devis.
 */
type DraftQuote = {
  locale: string
  firstName: string
  circuitTitle: string | null
  circuitSlug: string | null
  startDate: Date | null
  endDate: Date | null
  acceptedStartDate?: Date | null
  acceptedEndDate?: Date | null
  adults: number
  children: number
  vehicleLabel: string | null
  vehicleCount: number
  selectedDurationDays: number | null
}

type DraftAmount = { total: number; currency: string; vehicle?: number | null; driver?: number | null; fuel?: number | null; other?: number | null; emptyReturnDays?: number | null
  /** Kilomètres du carburant (transparence : circuit + retour à vide + visites) */
  fuelKm?: { distanceKm: number; circuitKm?: number; returnKm?: number; localKm?: number } | null }
type DraftSettings = { depositPercent: number; method: string; phoneNumber: string; accountHolder: string | null }

const T = {
  fr: {
    hello: (n: string) => `Bonjour ${n},`,
    intro: 'Merci pour votre demande. Voici ma proposition pour votre voyage à Madagascar.',
    trip: 'Votre voyage', circuit: 'Circuit', dates: 'Dates', duration: 'Durée', travellers: 'Voyageurs', vehicle: 'Véhicule', toDefine: 'à définir',
    days: (n: number) => `${n} jour${n > 1 ? 's' : ''}`, people: (a: number, c: number) => `${a} adulte${a > 1 ? 's' : ''}${c ? `, ${c} enfant${c > 1 ? 's' : ''}` : ''}`,
    price: 'Prix', total: 'Montant total', rental: 'Location du véhicule', allowance: 'Indemnité du chauffeur-guide', fuel: 'Carburant', other: 'Autres frais', emptyReturn: (n: number) => `(retour à vide de ${n} jour${n > 1 ? 's' : ''} compris)`,
    programme: (title: string, n: number) => `Votre programme personnalisé « ${title} » (${n} jour${n > 1 ? 's' : ''}, jour par jour) est joint à ce devis et se trouve aussi dans vos documents.`,
    emptyReturnLine: (n: number) => `dont ${n} jour${n > 1 ? 's' : ''} de retour à vide vers Antananarivo (véhicule + chauffeur), car le voyage se termine loin d’Antananarivo`,
    fuelKm: (t: string, c: string, r: string | null, l: string) => `${t} : ${c} de circuit${r ? ` + ${r} de retour à vide` : ''} + ${l} pour les déplacements pendant les visites`,
    included: 'Le prix comprend la location du véhicule, mon accompagnement comme chauffeur-guide et le carburant. Les droits d’accès aux visites et les entrées de parcs restent à votre charge.',
    deposit: (p: number, a: string) => `Pour confirmer la réservation : acompte de ${p} %, soit ${a}`, pay: (m: string, n: string, h: string | null) => `par ${m} au ${n}${h ? ` (${h})` : ''}, en indiquant la référence du devis.`,
    outro: 'Je reste à votre disposition pour adapter cette proposition à vos envies.', bye: 'À bientôt,', sign: 'Vonjy',
  },
  en: {
    hello: (n: string) => `Hello ${n},`,
    intro: 'Thank you for your request. Here is my proposal for your trip to Madagascar.',
    trip: 'Your trip', circuit: 'Tour', dates: 'Dates', duration: 'Duration', travellers: 'Travellers', vehicle: 'Vehicle', toDefine: 'to be confirmed',
    days: (n: number) => `${n} day${n > 1 ? 's' : ''}`, people: (a: number, c: number) => `${a} adult${a > 1 ? 's' : ''}${c ? `, ${c} child${c > 1 ? 'ren' : ''}` : ''}`,
    price: 'Price', total: 'Total amount', rental: 'Vehicle rental', allowance: 'Driver-guide allowance', fuel: 'Fuel', other: 'Other fees', emptyReturn: (n: number) => `(including ${n} empty-return day${n > 1 ? 's' : ''})`,
    programme: (title: string, n: number) => `Your tailor-made itinerary “${title}” (${n} day${n > 1 ? 's' : ''}, day by day) is attached to this quote and also available in your documents.`,
    emptyReturnLine: (n: number) => `including ${n} empty-return day${n > 1 ? 's' : ''} to Antananarivo (vehicle + driver), as the trip ends far from Antananarivo`,
    fuelKm: (t: string, c: string, r: string | null, l: string) => `${t}: ${c} of touring${r ? ` + ${r} of empty return` : ''} + ${l} for trips during visits`,
    included: 'The price includes the vehicle rental, my services as your driver-guide and fuel. Entrance fees for visits and parks are paid by you.',
    deposit: (p: number, a: string) => `To confirm the booking: ${p}% deposit, i.e. ${a}`, pay: (m: string, n: string, h: string | null) => `by ${m} to ${n}${h ? ` (${h})` : ''}, quoting the quote reference.`,
    outro: 'I remain at your disposal to adapt this proposal to your wishes.', bye: 'See you soon,', sign: 'Vonjy',
  },
  it: {
    hello: (n: string) => `Buongiorno ${n},`,
    intro: 'Grazie per la vostra richiesta. Ecco la mia proposta per il vostro viaggio in Madagascar.',
    trip: 'Il vostro viaggio', circuit: 'Circuito', dates: 'Date', duration: 'Durata', travellers: 'Viaggiatori', vehicle: 'Veicolo', toDefine: 'da definire',
    days: (n: number) => `${n} giorn${n > 1 ? 'i' : 'o'}`, people: (a: number, c: number) => `${a} adult${a > 1 ? 'i' : 'o'}${c ? `, ${c} bambin${c > 1 ? 'i' : 'o'}` : ''}`,
    price: 'Prezzo', total: 'Importo totale', rental: 'Noleggio del veicolo', allowance: 'Indennità dell’autista-guida', fuel: 'Carburante', other: 'Altre spese', emptyReturn: (n: number) => `(compresi ${n} giorn${n > 1 ? 'i' : 'o'} di rientro a vuoto)`,
    programme: (title: string, n: number) => `Il vostro programma su misura «${title}» (${n} giorn${n > 1 ? 'i' : 'o'}, giorno per giorno) è allegato a questo preventivo e si trova anche nei vostri documenti.`,
    emptyReturnLine: (n: number) => `di cui ${n} giorn${n > 1 ? 'i' : 'o'} di rientro a vuoto verso Antananarivo (veicolo + autista), perché il viaggio termina lontano da Antananarivo`,
    fuelKm: (t: string, c: string, r: string | null, l: string) => `${t}: ${c} di circuito${r ? ` + ${r} di rientro a vuoto` : ''} + ${l} per gli spostamenti durante le visite`,
    included: 'Il prezzo comprende il noleggio del veicolo, il mio accompagnamento come autista-guida e il carburante. I biglietti d’ingresso alle visite e ai parchi sono a vostro carico.',
    deposit: (p: number, a: string) => `Per confermare la prenotazione: acconto del ${p}%, cioè ${a}`, pay: (m: string, n: string, h: string | null) => `tramite ${m} al ${n}${h ? ` (${h})` : ''}, indicando il riferimento del preventivo.`,
    outro: 'Resto a vostra disposizione per adattare questa proposta ai vostri desideri.', bye: 'A presto,', sign: 'Vonjy',
  },
}

/** Programme personnalisé partagé avec le client (titre et nombre de jours) */
type DraftProgramme = { title: string; days: number } | null

export function buildQuoteDraft(q: DraftQuote, amount: DraftAmount | null, settings: DraftSettings, programme: DraftProgramme = null) {
  const lang = q.locale === 'en' || q.locale === 'it' ? q.locale : 'fr'
  const t = T[lang]
  const intl = lang === 'en' ? 'en-GB' : lang === 'it' ? 'it-IT' : 'fr-FR'
  const money = (n: number) => formatAmount(n, amount?.currency || 'EUR', intl).replace(/[  ]/g, ' ')
  const start = q.acceptedStartDate || q.startDate
  const end = q.acceptedEndDate || q.endDate
  const days = q.selectedDurationDays || (start && end && end >= start ? Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1 : null) || programme?.days || null

  const lines = [
    t.hello(q.firstName),
    '',
    t.intro,
    '',
    `${t.trip}`,
    `- ${t.circuit} : ${q.circuitTitle || q.circuitSlug || t.toDefine}`,
    `- ${t.dates} : ${start ? `${formatTripDate(start, lang)} → ${end ? formatTripDate(end, lang) : t.toDefine}` : t.toDefine}`,
    ...(days ? [`- ${t.duration} : ${t.days(days)}`] : []),
    `- ${t.travellers} : ${t.people(q.adults, q.children)}`,
    `- ${t.vehicle} : ${q.vehicleLabel ? `${q.vehicleLabel}${q.vehicleCount > 1 ? ` × ${q.vehicleCount}` : ''}` : t.toDefine}`,
  ]
  if (programme) lines.push('', t.programme(programme.title, programme.days))
  if (amount) {
    lines.push('', t.price, `- ${t.total} : ${money(amount.total)}${amount.emptyReturnDays ? ` ${t.emptyReturn(amount.emptyReturnDays)}` : ''}`)
    if (amount.vehicle) lines.push(`  · ${t.rental} : ${money(amount.vehicle)}`)
    if (amount.driver) lines.push(`  · ${t.allowance} : ${money(amount.driver)}`)
    if (amount.emptyReturnDays) lines.push(`    (${t.emptyReturnLine(amount.emptyReturnDays)})`)
    if (amount.fuel) lines.push(`  · ${t.fuel} : ${money(amount.fuel)}`)
    const fk = amount.fuelKm
    if (amount.fuel && fk?.circuitKm !== undefined && fk.localKm !== undefined) {
      const km = (n: number) => `${new Intl.NumberFormat(intl, { useGrouping: 'always' }).format(n)} km`
      lines.push(`    (${t.fuelKm(km(fk.distanceKm), km(fk.circuitKm), fk.returnKm ? km(fk.returnKm) : null, km(fk.localKm))})`)
    }
    if (amount.other) lines.push(`  · ${t.other} : ${money(amount.other)}`)
    lines.push('', t.included)
    const deposit = depositAmount(amount.total, settings.depositPercent)
    if (deposit && settings.depositPercent > 0) lines.push('', `${t.deposit(settings.depositPercent, money(deposit))} ${t.pay(settings.method, settings.phoneNumber, settings.accountHolder)}`)
  } else {
    lines.push('', t.included)
  }
  lines.push('', t.outro, '', t.bye, t.sign)
  return lines.join('\n')
}
