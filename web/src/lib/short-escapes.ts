/**
 * Escapades de quelques jours (profil du chauffeur-guide, /chauffeur-guide) : idées à ajouter avant ou après un circuit,
 * qui ne sont PAS des circuits (absentes de Sanity et du calcul de prix). Aussi réparties dans Idées de circuits
 * depuis le 16/12/2026 (TOUR_IDEAS_ESCAPE_GROUP, page tour-ideas). Textes fournis par Vonjy
 * le 15/12/2026, mis à sa voix ; durées et distances approximatives. Ne rien ajouter sans source.
 */
export type EscapeLang = 'fr' | 'en' | 'it'
type L = Record<EscapeLang, string>

export type ShortEscape = {
  id: string
  title: L
  /** Période, formulée positivement (aucun voyage n'est déconseillé) */
  when: L
  length: L
  summary: L
  days: L[]
  note?: L
}

export const SHORT_ESCAPES: ShortEscape[] = [
  {
    id: 'rn4-ankarafantsika-mahajanga',
    title: { fr: 'RN4, Ankarafantsika et Mahajanga', en: 'RN4, Ankarafantsika and Mahajanga', it: 'RN4, Ankarafantsika e Mahajanga' },
    when: { fr: 'Idéal de mai à octobre', en: 'Best from May to October', it: 'Ideale da maggio a ottobre' },
    length: { fr: '5 jours / 4 nuits · environ 1 150 km aller-retour', en: '5 days / 4 nights · about 1,150 km round trip', it: '5 giorni / 4 notti · circa 1.150 km andata e ritorno' },
    summary: {
      fr: 'Faune, oiseaux et paysages du Nord-Ouest, avec une fin de voyage au bord de la mer.',
      en: 'Wildlife, birds and landscapes of the North-West, ending by the sea.',
      it: 'Fauna, uccelli e paesaggi del Nord-Ovest, con la fine del viaggio in riva al mare.',
    },
    days: [
      {
        fr: 'Jour 1 : Antananarivo → Ankarafantsika (8 à 9 h de route). Longue journée sur la RN4, avec des arrêts à Ankazobe et Maevatanana. Arrivée en fin d’après-midi et marche de nuit pour observer les lémuriens nocturnes (microcèbes, avahis).',
        en: 'Day 1: Antananarivo → Ankarafantsika (8 to 9 hours’ drive). A long day on the RN4, with stops in Ankazobe and Maevatanana. Arrival in the late afternoon and a night walk to see nocturnal lemurs (mouse lemurs, woolly lemurs).',
        it: 'Giorno 1: Antananarivo → Ankarafantsika (8-9 ore di strada). Lunga giornata sulla RN4, con soste ad Ankazobe e Maevatanana. Arrivo nel tardo pomeriggio e passeggiata notturna per osservare i lemuri notturni (microcebi, avahi).',
      },
      {
        fr: 'Jour 2 : Parc national d’Ankarafantsika. Le matin, tour du lac Ravelobe : crocodiles du Nil, lémuriens, rapaces et le vanga de Van Dam, un oiseau endémique du parc. L’après-midi, canyon et lavaka d’Ankarokaroka, ou cascade selon la saison.',
        en: 'Day 2: Ankarafantsika National Park. In the morning, around Lake Ravelobe: Nile crocodiles, lemurs, birds of prey and Van Dam’s vanga, a bird endemic to the park. In the afternoon, the Ankarokaroka canyon and lavaka, or a waterfall depending on the season.',
        it: 'Giorno 2: Parco nazionale di Ankarafantsika. Al mattino, giro del lago Ravelobe: coccodrilli del Nilo, lemuri, rapaci e il vanga di Van Dam, un uccello endemico del parco. Nel pomeriggio, canyon e lavaka di Ankarokaroka, o cascata a seconda della stagione.',
      },
      {
        fr: 'Jour 3 : Ankarafantsika → Mahajanga (environ 2 h 30). Installation en bord de mer, puis coucher de soleil au Cirque Rouge.',
        en: 'Day 3: Ankarafantsika → Mahajanga (about 2.5 hours). Check-in by the sea, then sunset at the Cirque Rouge.',
        it: 'Giorno 3: Ankarafantsika → Mahajanga (circa 2 ore e mezza). Sistemazione in riva al mare, poi tramonto al Cirque Rouge.',
      },
      {
        fr: 'Jour 4 : Mahajanga. Baobab sacré, marché et front de mer, balade en bateau dans la baie de Bombetoka et les mangroves, détente à la plage. En option : traversée vers Katsepy.',
        en: 'Day 4: Mahajanga. The sacred baobab, market and seafront, a boat trip in Bombetoka Bay and the mangroves, relaxing on the beach. Optional: crossing to Katsepy.',
        it: 'Giorno 4: Mahajanga. Il baobab sacro, il mercato e il lungomare, gita in barca nella baia di Bombetoka e tra le mangrovie, relax in spiaggia. In opzione: traversata verso Katsepy.',
      },
      {
        fr: 'Jour 5 : retour vers Antananarivo (10 à 11 h). Si le temps est compté : vol Mahajanga – Antananarivo.',
        en: 'Day 5: back to Antananarivo (10 to 11 hours). If time is short: Mahajanga – Antananarivo flight.',
        it: 'Giorno 5: ritorno ad Antananarivo (10-11 ore). Se avete poco tempo: volo Mahajanga – Antananarivo.',
      },
    ],
  },
  {
    id: 'hauts-plateaux-artisanat',
    title: { fr: 'Hauts Plateaux, artisanat et traditions', en: 'Highlands, crafts and traditions', it: 'Altopiani, artigianato e tradizioni' },
    when: {
      fr: 'Idéal toute l’année : rizières vertes de décembre à mars, ciel dégagé de mai à octobre',
      en: 'Great all year: green rice fields from December to March, clear skies from May to October',
      it: 'Ideale tutto l’anno: risaie verdi da dicembre a marzo, cielo limpido da maggio a ottobre',
    },
    length: { fr: '5 jours / 4 nuits', en: '5 days / 4 nights', it: '5 giorni / 4 notti' },
    summary: {
      fr: 'Culture, savoir-faire et paysages de montagne, sans longues pistes. Il se prolonge naturellement par mon circuit Madagascar Sud et RN7.',
      en: 'Culture, craftsmanship and mountain landscapes, without long tracks. It naturally continues with my Southern Madagascar and RN7 tour.',
      it: 'Cultura, saper fare e paesaggi di montagna, senza lunghe piste. Si prolunga naturalmente con il mio circuito Madagascar Sud e RN7.',
    },
    days: [
      {
        fr: 'Jour 1 : Antananarivo → Ambohimanga → Antsirabe (environ 4 h de route, plus la visite). Matinée sur la colline royale d’Ambohimanga (patrimoine mondial de l’UNESCO), puis route vers Antsirabe. Fin de journée en pousse-pousse.',
        en: 'Day 1: Antananarivo → Ambohimanga → Antsirabe (about 4 hours’ drive, plus the visit). Morning on the royal hill of Ambohimanga (UNESCO World Heritage), then on to Antsirabe. End of the day by rickshaw (pousse-pousse).',
        it: 'Giorno 1: Antananarivo → Ambohimanga → Antsirabe (circa 4 ore di strada, più la visita). Mattinata sulla collina reale di Ambohimanga (patrimonio mondiale UNESCO), poi strada verso Antsirabe. Fine giornata in pousse-pousse.',
      },
      {
        fr: 'Jour 2 : Antsirabe et ses environs. Lac Tritriva (lac de cratère), ateliers d’artisanat (modèles réduits, broderie, corne), thermes et ancienne gare.',
        en: 'Day 2: Antsirabe and its surroundings. Lake Tritriva (a crater lake), craft workshops (miniature models, embroidery, horn), the thermal baths and the old station.',
        it: 'Giorno 2: Antsirabe e dintorni. Lago Tritriva (lago vulcanico), laboratori artigianali (modellini, ricamo, corno), terme e vecchia stazione.',
      },
      {
        fr: 'Jour 3 : Antsirabe → Ambositra (environ 2 h). Capitale de la sculpture sur bois zafimaniry, savoir-faire inscrit à l’UNESCO : visite d’ateliers, et possibilité d’une excursion vers un village zafimaniry comme Antoetra, selon l’état de la piste.',
        en: 'Day 3: Antsirabe → Ambositra (about 2 hours). Capital of Zafimaniry woodcarving, a craft listed by UNESCO: workshop visits, and a possible excursion to a Zafimaniry village such as Antoetra, depending on the track.',
        it: 'Giorno 3: Antsirabe → Ambositra (circa 2 ore). Capitale della scultura su legno zafimaniry, saper fare iscritto dall’UNESCO: visita dei laboratori e possibile escursione in un villaggio zafimaniry come Antoetra, secondo lo stato della pista.',
      },
      {
        fr: 'Jour 4 : Ambositra → Fianarantsoa (environ 3 h). Haute-Ville, ruelles et églises, puis plantations de thé de Sahambavy.',
        en: 'Day 4: Ambositra → Fianarantsoa (about 3 hours). The Upper Town, its lanes and churches, then the Sahambavy tea plantations.',
        it: 'Giorno 4: Ambositra → Fianarantsoa (circa 3 ore). La Città Alta, vicoli e chiese, poi le piantagioni di tè di Sahambavy.',
      },
      {
        fr: 'Jour 5 : retour vers Antananarivo (8 à 9 h), ou suite vers la RN7 pour enchaîner avec mon circuit Sud.',
        en: 'Day 5: back to Antananarivo (8 to 9 hours), or on along the RN7 to continue with my Southern tour.',
        it: 'Giorno 5: ritorno ad Antananarivo (8-9 ore), oppure proseguimento sulla RN7 per continuare con il mio circuito Sud.',
      },
    ],
  },
  {
    id: 'sainte-marie-baleines',
    title: { fr: 'Sainte-Marie et les baleines à bosse', en: 'Sainte-Marie and the humpback whales', it: 'Sainte-Marie e le megattere' },
    when: { fr: 'Les baleines à bosse sont là de juillet à septembre', en: 'The humpback whales are there from July to September', it: 'Le megattere ci sono da luglio a settembre' },
    length: { fr: 'Quelques jours, selon votre programme', en: 'A few days, depending on your plans', it: 'Qualche giorno, secondo il vostro programma' },
    summary: {
      fr: 'Route vers Toamasina par la RN2, puis bateau ou vol vers l’île Sainte-Marie, pour la saison des baleines à bosse.',
      en: 'Drive to Toamasina on the RN2, then boat or flight to Sainte-Marie island, for the humpback whale season.',
      it: 'Strada verso Toamasina sulla RN2, poi barca o volo verso l’isola di Sainte-Marie, per la stagione delle megattere.',
    },
    days: [],
  },
]

export const SHORT_ESCAPES_NOTE: L = {
  fr: 'Les durées de route et les distances sont approximatives.',
  en: 'Driving times and distances are approximate.',
  it: 'Le durate di guida e le distanze sono indicative.',
}
