/**
 * Guide repliable en haut de la fenêtre « Demande de devis » (comme le guide des pages Admin).
 * C'est Vonjy qui parle ; vouvoiement dans les trois langues (voi en italien).
 * Au-dessus : un mot personnel de Vonjy avec sa photo, pour que la demande parte vers quelqu'un.
 */
import Image from 'next/image'

type Lang = 'fr' | 'en' | 'it'

const HELLO: Record<Lang, { name: string; text: string }> = {
  fr: { name: 'Vonjy, votre chauffeur-guide', text: 'Moi et mon équipe lisons chaque demande avec attention et vous répondons sous 24 à 48 heures ouvrées. Dites-nous simplement ce qui vous ferait plaisir.' },
  en: { name: 'Vonjy, your driver-guide', text: 'My team and I read every request carefully and reply within 24 to 48 business hours. Just tell us what would make your trip special.' },
  it: { name: 'Vonjy, il vostro autista-guida', text: 'Io e il mio team leggiamo con attenzione ogni richiesta e vi rispondiamo entro 24-48 ore lavorative. Diteci semplicemente cosa vi farebbe piacere.' },
}

const GUIDE: Record<Lang, { title: string; sep: string; show: string; hide: string; intro: string; steps: { title: string; text: string }[]; note: string }> = {
  fr: {
    title: 'Guide : comment remplir votre demande',
    sep: ' : ',
    show: 'Afficher',
    hide: 'Masquer',
    intro: 'Quelques minutes suffisent. Seuls le prénom, le nom, l’e-mail et le téléphone sont obligatoires : le reste m’aide à préparer un devis précis.',
    steps: [
      { title: 'Type de prestation', text: 'Circuit (un de mes circuits ou une combinaison), Location avec chauffeur (voiture et chauffeur-guide, à vos dates) ou Transfert (aéroport, hôtel…). Pour un transfert, indiquez le lieu de prise en charge et la destination.' },
      { title: 'Circuit et extensions', text: 'Choisissez un circuit principal, puis ajoutez si vous le souhaitez une ou plusieurs extensions. La durée indicative s’affiche selon la saison. Vous hésitez ? Laissez le choix vide et décrivez vos envies dans le message.' },
      { title: 'Dates', text: 'Indiquez vos dates de départ et de retour, même approximatives. Si votre séjour est plus long que le circuit, je vous propose un circuit complémentaire ou d’ajuster la date de retour : c’est vous qui choisissez.' },
      { title: 'Voyageurs et véhicule', text: 'Nombre d’adultes et d’enfants. L’estimation choisit un véhicule adapté ; vous pouvez en choisir un autre.' },
      { title: 'Estimation', text: 'Un prix indicatif s’affiche : véhicule, chauffeur-guide et carburant compris, avec l’acompte demandé à la réservation. Le prix définitif figure dans votre devis personnalisé.' },
      { title: 'Message', text: 'Vos envies, vos questions, votre budget, un régime alimentaire… tout ce qui m’aide à préparer votre voyage.' },
      { title: 'Envoi', text: 'Un récapitulatif s’affiche avant l’envoi : vérifiez, puis confirmez. Vous recevez aussitôt une référence et un e-mail de confirmation.' },
    ],
    note: 'Aucun paiement n’est demandé à ce stade. Mon équipe et moi vous envoyons ensuite votre devis personnalisé.',
  },
  en: {
    title: 'Guide: how to fill in your request',
    sep: ': ',
    show: 'Show',
    hide: 'Hide',
    intro: 'It only takes a few minutes. Only your first name, last name, e-mail and phone are required: everything else helps me prepare an accurate quote.',
    steps: [
      { title: 'Type of service', text: 'Tour (one of my tours or a combination), Car with driver (car and driver-guide, on your dates) or Transfer (airport, hotel…). For a transfer, enter the pick-up place and the destination.' },
      { title: 'Tour and extensions', text: 'Choose a main tour, then add one or more extensions if you wish. The indicative duration is shown according to the season. Not sure yet? Leave it empty and describe your wishes in the message.' },
      { title: 'Dates', text: 'Enter your departure and return dates, even approximate ones. If your stay is longer than the tour, I suggest an additional tour or adjusting your return date: the choice is yours.' },
      { title: 'Travellers and vehicle', text: 'Number of adults and children. The estimate picks a suitable vehicle; you can choose another one.' },
      { title: 'Estimate', text: 'An indicative price is shown: vehicle, driver-guide and fuel included, with the deposit requested at booking. The final price is in your personalised quote.' },
      { title: 'Message', text: 'Your wishes, questions, budget, dietary needs… anything that helps me prepare your trip.' },
      { title: 'Sending', text: 'A summary is shown before sending: check it, then confirm. You immediately receive a reference and a confirmation e-mail.' },
    ],
    note: 'No payment is requested at this stage. My team and I will then send you your personalised quote.',
  },
  it: {
    title: 'Guida: come compilare la vostra richiesta',
    sep: ': ',
    show: 'Mostra',
    hide: 'Nascondi',
    intro: 'Bastano pochi minuti. Sono obbligatori solo nome, cognome, e-mail e telefono: il resto mi aiuta a prepararvi un preventivo preciso.',
    steps: [
      { title: 'Tipo di servizio', text: 'Circuito (uno dei miei circuiti o una combinazione), Auto con autista (auto e autista-guida, nelle vostre date) o Transfer (aeroporto, hotel…). Per un transfer, indicate il luogo di partenza e la destinazione.' },
      { title: 'Circuito ed estensioni', text: 'Scegliete un circuito principale, poi aggiungete se volete una o più estensioni. La durata indicativa si mostra secondo la stagione. Non siete sicuri? Lasciate vuota la scelta e descrivete i vostri desideri nel messaggio.' },
      { title: 'Date', text: 'Indicate le date di partenza e di ritorno, anche approssimative. Se il vostro soggiorno è più lungo del circuito, vi propongo un circuito aggiuntivo o di modificare la data di ritorno: scegliete voi.' },
      { title: 'Viaggiatori e veicolo', text: 'Numero di adulti e bambini. La stima sceglie un veicolo adatto; potete sceglierne un altro.' },
      { title: 'Stima', text: 'Si mostra un prezzo indicativo: veicolo, autista-guida e carburante inclusi, con l’acconto richiesto alla prenotazione. Il prezzo definitivo è nel vostro preventivo personalizzato.' },
      { title: 'Messaggio', text: 'I vostri desideri, le vostre domande, il budget, un regime alimentare… tutto ciò che mi aiuta a preparare il vostro viaggio.' },
      { title: 'Invio', text: 'Prima dell’invio si mostra un riepilogo: controllatelo, poi confermate. Ricevete subito un riferimento e un’e-mail di conferma.' },
    ],
    note: 'In questa fase non è richiesto alcun pagamento. Io e il mio team vi invieremo poi il vostro preventivo personalizzato.',
  },
}

export function QuoteFormGuide({ locale }: { locale: string }) {
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const g = GUIDE[lang]
  const h = HELLO[lang]
  return (
    <>
    <div className="mb-4 flex items-start gap-3 rounded-2xl bg-[#F6F1E9] p-3 text-left">
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
        {/* Recadrage sur le visage de Vonjy (même réglage que la fiche circuit) */}
        <Image src="/sary/vonjy-accueil.jpeg" alt="" fill sizes="160px" className="object-cover" style={{ objectPosition: '23% 60%', transform: 'scale(3.2)', transformOrigin: '5% 63%' }} />
      </span>
      <span className="min-w-0 text-sm leading-5 text-[#13302A]">
        <span className="block font-semibold">{h.name}</span>
        <span className="block text-[#13302A]/80">{h.text}</span>
      </span>
    </div>
    <details className="group mb-6 rounded-2xl border border-[#13302A]/15 bg-white/70 text-left">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-[#13302A] [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#13302A]/40 text-xs">?</span>
        <span className="flex-1">{g.title}</span>
        <span className="text-xs font-medium text-[#13302A]/70 group-open:hidden">{g.show}</span>
        <span className="hidden text-xs font-medium text-[#13302A]/70 group-open:inline">{g.hide}</span>
        <span aria-hidden="true" className="text-[#13302A]/70 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-3 border-t border-[#13302A]/10 px-4 py-3 text-sm text-gray-700">
        <p>{g.intro}</p>
        <ol className="space-y-2">
          {g.steps.map((s, i) => (
            <li key={s.title} className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#13302A] text-[11px] font-semibold text-white">{i + 1}</span>
              <span><strong className="text-[#13302A]">{s.title}{g.sep}</strong>{s.text}</span>
            </li>
          ))}
        </ol>
        <p className="rounded-lg bg-[#F6F1E9] px-3 py-2 text-[#13302A]">{g.note}</p>
      </div>
    </details>
    </>
  )
}
