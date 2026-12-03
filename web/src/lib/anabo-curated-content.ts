import type { Locale } from './i18n'

export type CarouselCategory =
  | "national_park"
  | "reserve"
  | "hotel"
  | "restaurant";

export type LocalizedText = Record<Locale, string>

export interface CarouselItem {
  id: string;
  slug: string;
  category: CarouselCategory;
  alsoCategories?: CarouselCategory[];
  name: LocalizedText;
  specialty: LocalizedText;
  description?: LocalizedText;
  location: {
    region: string;
    townOrArea: string;
    address?: LocalizedText;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  media: {
    logoUrl?: string;
    imageUrl: string;
    alt: LocalizedText;
  };
  circuitSlugs: string[];
  active: boolean;
}

export interface TourIdeaLocalized {
  slug: string;
  title: LocalizedText;
  summary: LocalizedText;
}

export const ANABO_TOUR_IDEAS_I18N: TourIdeaLocalized[] = [
  {
    slug: "ampefy-et-la-cascade-lily",
    title: {
      fr: "Ampefy et la cascade Lily",
      en: "Ampefy & Lilly",
      it: "Ampefy e la cascata Lily",
    },
    summary: {
      fr: "Escapade dans l'Itasy : cascade de la Lily, lac volcanique, geysers d'Analavory et vie locale.",
      en: "Escape in Itasy: Lily Waterfall, volcanic lake, Analavory geysers & local life.",
      it: "Escursione nell'Itasy: cascata Lily, lago vulcanico, geyser di Analavory e vita locale.",
    },
  },
  {
    slug: "andasibe-et-ses-lemuriens",
    title: {
      fr: "Andasibe et ses lémuriens",
      en: "Andasibe & Lemurs",
      it: "Andasibe e i suoi lemuri",
    },
    summary: {
      fr: "Forêt tropicale humide, Indri-Indri, caméléons, faune endémique et sorties nocturnes.",
      en: "Humid rainforest, Indri lemur, chameleons, endemic wildlife & night walks.",
      it: "Foresta pluviale, Indri-Indri, camaleonti, fauna endemica e passeggiate notturne.",
    },
  },
  {
    slug: "baobab-et-tsingy",
    title: {
      fr: "Baobab et Tsingy",
      en: "Baobabs And Tsingy",
      it: "Baobab e Tsingy",
    },
    summary: {
      fr: "Sud-ouest authentique : Morondava, rivière Tsiribihina, allée des Baobabs et Tsingy de Bemaraha.",
      en: "Authentic southwest: Morondava, Tsiribihina River, Avenue of the Baobabs & Tsingy.",
      it: "Sud-ovest autentico: Morondava, fiume Tsiribihina, Viale dei Baobab e Tsingy di Bemaraha.",
    },
  },
  {
    slug: "circuit-du-grand-sud",
    title: {
      fr: "Circuit du Grand Sud",
      en: "Grand Sud Roadtrip",
      it: "Circuito del Grande Sud",
    },
    summary: {
      fr: "Rivière Tsiribihina, Tsingy, piste côtière de Morondava à Tuléar et RN7.",
      en: "Tsiribihina River, Tsingy, coastal off-road route from Morondava to Toliara & RN7.",
      it: "Fiume Tsiribihina, Tsingy, pista costiera da Morondava a Toliara e RN7.",
    },
  },
  {
    slug: "sud-et-rn7",
    title: {
      fr: "Sud et RN7",
      en: "Madagascar South And RN7 Roadtrip",
      it: "Sud e RN7",
    },
    summary: {
      fr: "Hauts plateaux, Ranomafana, Ambalavao / Anja, Tsaranoro, Isalo et littoral d'Ifaty ou Anakao.",
      en: "Highlands, Ranomafana, Ambalavao / Anja, Tsaranoro, Isalo & Ifaty or Anakao coast.",
      it: "Altipiani, Ranomafana, Ambalavao / Anja, Tsaranoro, Isalo e costa di Ifaty o Anakao.",
    },
  },
  {
    slug: "circuit-safari-en-voiture",
    title: {
      fr: "Circuit safari en voiture",
      en: "Wildlife Tour",
      it: "Tour naturalistico in auto",
    },
    summary: {
      fr: "Biodiversité, parcs nationaux et réserves (Andasibe, Ankarafantsika, Ranomafana, Isalo, Zombitse, Anja).",
      en: "Biodiversity, national parks & reserves (Andasibe, Ankarafantsika, Ranomafana, Isalo, Zombitse, Anja).",
      it: "Biodiversità, parchi nazionali e riserve (Andasibe, Ankarafantsika, Ranomafana, Isalo, Zombitse, Anja).",
    },
  },
  {
    slug: "cote-est-et-lemuriens",
    title: {
      fr: "Côte Est et lémuriens",
      en: "East Coast & Lemurs",
      it: "Costa Est e lemuri",
    },
    summary: {
      fr: "Andasibe, canal de Pangalane, réserve de Palmarium et île Sainte-Marie.",
      en: "Andasibe, Pangalane Canal, Palmarium Reserve & Sainte-Marie Island.",
      it: "Andasibe, canale dei Pangalanes, riserva di Palmarium e isola di Sainte-Marie.",
    },
  },
  {
    slug: "train-manakara",
    title: {
      fr: "Train Manakara",
      en: "The Manakara Train",
      it: "Treno di Manakara",
    },
    summary: {
      fr: "Ligne ferroviaire de Fianarantsoa à Manakara à travers la côte est luxuriante et la culture locale.",
      en: "Train journey from Fianarantsoa to Manakara through lush East Coast scenery and local culture.",
      it: "Viaggio in treno da Fianarantsoa a Manakara tra paesaggi rigogliosi della Costa Est e cultura locale.",
    },
  },
  {
    slug: "circuit-nord-et-nosibe",
    title: {
      fr: "Circuit Nord et Nosibe",
      en: "North & Nosibe",
      it: "Circuito del Nord e Nosibe",
    },
    summary: {
      fr: "Ankarafantsika, Mahajanga, Marojejy, Ankarana, Antsiranana et archipel de Nosy Be.",
      en: "Ankarafantsika, Mahajanga, Marojejy, Ankarana, Antsiranana & Nosy Be archipelago.",
      it: "Ankarafantsika, Mahajanga, Marojejy, Ankarana, Antsiranana e arcipelago di Nosy Be.",
    },
  },
  {
    slug: "birding-tour-madagascar",
    title: {
      fr: "Circuit ornithologique Madagascar",
      en: "Birding Tour Madagascar",
      it: "Birding Tour Madagascar",
    },
    summary: {
      fr: "Observation des oiseaux endémiques à travers les parcs et réserves de l'île.",
      en: "Spotting endemic birds across the island's parks and reserves.",
      it: "Osservazione degli uccelli endemici tra parchi e riserve dell'isola.",
    },
  },
  {
    slug: "voyage-sur-mesure-a-madagascar",
    title: {
      fr: "Voyage sur mesure à Madagascar",
      en: "Tailor-Made Travel In Madagascar",
      it: "Viaggio su misura in Madagascar",
    },
    summary: {
      fr: "Itinéraire personnalisé selon vos dates, votre rythme, vos envies et le véhicule choisi.",
      en: "Custom itinerary tailored to your dates, pace, interests and chosen vehicle.",
      it: "Itinerario personalizzato in base a date, ritmo, interessi e veicolo scelto.",
    },
  },
];

export const ANABO_CAROUSEL_ITEMS: CarouselItem[] = [
  // --- PARCS NATIONAUX & RÉSERVES ---
  {
    id: "park-andasibe",
    slug: "andasibe-analamazaotra",
    category: "national_park",
    name: {
      fr: "Parc national d'Andasibe (Analamazaotra)",
      en: "Andasibe National Park (Analamazaotra)",
      it: "Parco Nazionale di Andasibe (Analamazaotra)",
    },
    specialty: {
      fr: "Indri-Indri, lémuriens, caméléons & forêt tropicale humide",
      en: "Indri-Indri, lemurs, chameleons & rainforest",
      it: "Indri-Indri, lemuri, camaleonti e foresta pluviale",
    },
    location: {
      region: "Alaotra-Mangoro",
      townOrArea: "Andasibe (RN2)",
      address: {
        fr: "Andasibe, est de Madagascar",
        en: "Andasibe, Eastern Madagascar",
        it: "Andasibe, Madagascar orientale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/3-Analamazaotra.jpg",
      alt: {
        fr: "Forêt tropicale et faune du parc national d'Andasibe",
        en: "Rainforest and wildlife in Andasibe National Park",
        it: "Foresta pluviale e fauna del Parco Nazionale di Andasibe",
      },
    },
    circuitSlugs: [
      "andasibe-et-ses-lemuriens",
      "cote-est-et-lemuriens",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-mantadia",
    slug: "mantadia",
    category: "national_park",
    name: {
      fr: "Parc national de Mantadia",
      en: "Mantadia National Park",
      it: "Parco Nazionale di Mantadia",
    },
    specialty: {
      fr: "Forêt humide d'altitude, lémuriens & biodiversité endémique",
      en: "Highland rainforest, lemurs & endemic biodiversity",
      it: "Foresta pluviale d'altura, lemuri e biodiversità endemica",
    },
    location: {
      region: "Alaotra-Mangoro",
      townOrArea: "Andasibe / Mantadia",
      address: {
        fr: "À proximité d'Andasibe, est de Madagascar",
        en: "Near Andasibe, Eastern Madagascar",
        it: "Vicino ad Andasibe, Madagascar orientale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/2-Chute-de-Iaroka-a-Andasibe.jpg",
      alt: {
        fr: "Paysage forestier du parc national de Mantadia",
        en: "Forest landscape of Mantadia National Park",
        it: "Paesaggio forestale del Parco Nazionale di Mantadia",
      },
    },
    circuitSlugs: [
      "andasibe-et-ses-lemuriens",
      "cote-est-et-lemuriens",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-ranomafana",
    slug: "ranomafana",
    category: "national_park",
    name: {
      fr: "Parc national de Ranomafana",
      en: "Ranomafana National Park",
      it: "Parco Nazionale di Ranomafana",
    },
    specialty: {
      fr: "Forêt tropicale UNESCO, lémurien bambou doré, oiseaux & reptiles",
      en: "UNESCO rainforest, golden bamboo lemur, birds & reptiles",
      it: "Foresta pluviale UNESCO, lemure del bambù dorato, uccelli e rettili",
    },
    location: {
      region: "Vatovavy / Haute Matsiatra",
      townOrArea: "Ranomafana (RN7)",
      address: {
        fr: "Ranomafana, le long de la RN7",
        en: "Ranomafana, along RN7",
        it: "Ranomafana, lungo la RN7",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/31ranomafananp-2.jpg",
      alt: {
        fr: "Forêt tropicale humide du parc national de Ranomafana",
        en: "Humid rainforest of Ranomafana National Park",
        it: "Foresta pluviale umida del Parco Nazionale di Ranomafana",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "train-manakara",
      "circuit-safari-en-voiture",
      "circuit-du-grand-sud",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-isalo",
    slug: "isalo",
    category: "national_park",
    name: {
      fr: "Parc national de l'Isalo",
      en: "Isalo National Park",
      it: "Parco Nazionale dell'Isalo",
    },
    specialty: {
      fr: "Canyons de grès, piscines naturelles, oasis & lémuriens catta",
      en: "Sandstone canyons, natural pools, oases & ring-tailed lemurs",
      it: "Canyon di arenaria, piscine naturali, oasi e lemuri catta",
    },
    location: {
      region: "Ihorombe",
      townOrArea: "Ranohira (RN7)",
      address: {
        fr: "Ranohira, sud de Madagascar",
        en: "Ranohira, Southern Madagascar",
        it: "Ranohira, Madagascar meridionale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/isalo-national-park.jpg",
      alt: {
        fr: "Massif gréseux et canyons du parc national de l'Isalo",
        en: "Sandstone formations and canyons of Isalo National Park",
        it: "Formazioni in arenaria e canyon del Parco Nazionale dell'Isalo",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "circuit-du-grand-sud",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-zombitse-vohibasia",
    slug: "zombitse-vohibasia",
    category: "national_park",
    name: {
      fr: "Parc national de Zombitse-Vohibasia",
      en: "Zombitse-Vohibasia National Park",
      it: "Parco Nazionale di Zombitse-Vohibasia",
    },
    specialty: {
      fr: "Forêt sèche, oiseaux endémiques, sifakas de Verreaux & baobabs",
      en: "Dry forest, endemic birds, Verreaux's sifakas & baobabs",
      it: "Foresta secca, uccelli endemici, sifaka di Verreaux e baobab",
    },
    location: {
      region: "Atsimo-Andrefana",
      townOrArea: "Entre Isalo et Toliara (RN7)",
      address: {
        fr: "Axe Ranohira – Toliara (RN7)",
        en: "Ranohira – Toliara road (RN7)",
        it: "Tratto Ranohira – Toliara (RN7)",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/zombitseowl.jpg",
      alt: {
        fr: "Forêt sèche et faune du parc national de Zombitse-Vohibasia",
        en: "Dry forest and wildlife of Zombitse-Vohibasia National Park",
        it: "Foresta secca e fauna del Parco Nazionale di Zombitse-Vohibasia",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "circuit-du-grand-sud",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-ankarafantsika",
    slug: "ankarafantsika",
    category: "national_park",
    name: {
      fr: "Parc national d'Ankarafantsika",
      en: "Ankarafantsika National Park",
      it: "Parco Nazionale di Ankarafantsika",
    },
    specialty: {
      fr: "Royaume des oiseaux, pygargue vocifère & sifaka de Coquerel",
      en: "Bird paradise, Madagascar fish eagle & Coquerel's sifaka",
      it: "Regno degli uccelli, aquila pescatrice del Madagascar e sifaka di Coquerel",
    },
    location: {
      region: "Boeny",
      townOrArea: "Ampijoroa (RN4)",
      address: {
        fr: "Ampijoroa, nord-ouest de Madagascar",
        en: "Ampijoroa, Northwestern Madagascar",
        it: "Ampijoroa, Madagascar nord-occidentale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/25ankarafantsika.jpg",
      alt: {
        fr: "Forêt sèche et faune du parc national d'Ankarafantsika",
        en: "Dry forest and wildlife of Ankarafantsika National Park",
        it: "Foresta secca e fauna del Parco Nazionale di Ankarafantsika",
      },
    },
    circuitSlugs: [
      "circuit-nord-et-nosibe",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "park-tsingy-bemaraha",
    slug: "tsingy-de-bemaraha",
    category: "national_park",
    name: {
      fr: "Tsingy de Bemaraha",
      en: "Tsingy de Bemaraha",
      it: "Tsingy di Bemaraha",
    },
    specialty: {
      fr: "Massif calcaire UNESCO, pics acérés, ponts suspendus & canyons",
      en: "UNESCO limestone peaks, suspension bridges & canyons",
      it: "Formazioni calcaree UNESCO, ponti sospesi e canyon",
    },
    location: {
      region: "Melaky",
      townOrArea: "Bekopaka",
      address: {
        fr: "Bekopaka, ouest de Madagascar",
        en: "Bekopaka, Western Madagascar",
        it: "Bekopaka, Madagascar occidentale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/suspension-bridges-of-tsingy-de-bemaraha.jpg",
      alt: {
        fr: "Pics calcaires et pont suspendu des Tsingy de Bemaraha",
        en: "Limestone pinnacles and suspension bridge at Tsingy de Bemaraha",
        it: "Pinnacoli calcarei e ponte sospeso degli Tsingy di Bemaraha",
      },
    },
    circuitSlugs: [
      "baobab-et-tsingy",
      "circuit-du-grand-sud",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "reserve-anja-ambalavao",
    slug: "reserve-anja-ambalavao",
    category: "reserve",
    name: {
      fr: "Réserve d'Anja",
      en: "Anja Community Reserve",
      it: "Riserva Comunitaria di Anja",
    },
    specialty: {
      fr: "Lémuriens à queue annelée (catta), rochers granitiques & caméléons",
      en: "Ring-tailed lemurs, granite boulders & chameleons",
      it: "Lemuri dalla coda ad anelli, rocce granitiche e camaleonti",
    },
    location: {
      region: "Haute Matsiatra",
      townOrArea: "Ambalavao (RN7)",
      address: {
        fr: "Ambalavao, sud de Madagascar",
        en: "Ambalavao, Southern Madagascar",
        it: "Ambalavao, Madagascar meridionale",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/catta2500.jpg",
      alt: {
        fr: "Lémuriens catta et paysages granitiques de la réserve d'Anja",
        en: "Ring-tailed lemurs and granite scenery in Anja Reserve",
        it: "Lemuri catta e paesaggi granitici della Riserva di Anja",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },

  // --- HÉBERGEMENTS & RESTAURANTS ---
  {
    id: "hotel-relais-mantadia",
    slug: "relais-de-mantadia",
    category: "hotel",
    name: {
      fr: "Relais de Mantadia",
      en: "Relais de Mantadia",
      it: "Relais de Mantadia",
    },
    specialty: {
      fr: "Hôtel-restaurant en forêt d'eucalyptus, table au feu de bois & spa",
      en: "Forest hotel & restaurant in eucalyptus woods, wood-fired dining & spa",
      it: "Hotel-ristorante nella foresta di eucalipti, cucina al camino e spa",
    },
    location: {
      region: "Alaotra-Mangoro",
      townOrArea: "Andasibe",
      address: {
        fr: "Route de Mantadia, Andasibe 514",
        en: "Route de Mantadia, Andasibe 514",
        it: "Route de Mantadia, Andasibe 514",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/9-Andasibe.jpg",
      alt: {
        fr: "Photo d’illustration : la forêt d’Andasibe et sa faune",
        en: "Illustrative photo: the Andasibe forest and its wildlife",
        it: "Foto illustrativa: la foresta di Andasibe e la sua fauna",
      },
    },
    circuitSlugs: [
      "andasibe-et-ses-lemuriens",
      "cote-est-et-lemuriens",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-mantadia-lodge",
    slug: "mantadia-lodge",
    category: "hotel",
    name: {
      fr: "Mantadia Lodge",
      en: "Mantadia Lodge",
      it: "Mantadia Lodge",
    },
    specialty: {
      fr: "Cuisine fraîche locale (zébu, romazava), piscine & Herbal Spa avec vue forêt",
      en: "Fresh local cuisine (zebu, romazava), pool & Herbal Spa overlooking the forest",
      it: "Cucina fresca locale (zebù, romazava), piscina e Herbal Spa con vista foresta",
    },
    location: {
      region: "Alaotra-Mangoro",
      townOrArea: "Andasibe",
      address: {
        fr: "Perinet II, Andasibe 514",
        en: "Perinet II, Andasibe 514",
        it: "Perinet II, Andasibe 514",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/4-ruffed-lemur.jpg",
      alt: {
        fr: "Photo d’illustration : le parc de Mantadia et ses lémuriens",
        en: "Illustrative photo: Mantadia National Park and its lemurs",
        it: "Foto illustrativa: il parco di Mantadia e i suoi lemuri",
      },
    },
    circuitSlugs: [
      "andasibe-et-ses-lemuriens",
      "cote-est-et-lemuriens",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-anja-reserve-lodge",
    slug: "the-anja-reserve-lodge-restaurant",
    category: "hotel",
    name: {
      fr: "The Anja Reserve Lodge & Restaurant",
      en: "The Anja Reserve Lodge & Restaurant",
      it: "The Anja Reserve Lodge & Restaurant",
    },
    specialty: {
      fr: "Restaurant de produits frais, vue sur les rochers granitiques & tourisme solidaire",
      en: "Fresh local cuisine, granite peak views & community-based tourism",
      it: "Cucina con prodotti freschi, vista sulle rocce granitiche e turismo solidale",
    },
    location: {
      region: "Haute Matsiatra",
      townOrArea: "Ambalavao (RN7)",
      address: {
        fr: "Réserve communautaire d'Anja, km 12 RN7, Ambalavao 303",
        en: "Anja Community Reserve, km 12 RN7, Ambalavao 303",
        it: "Riserva Comunitaria di Anja, km 12 RN7, Ambalavao 303",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/lemur-catta.jpg",
      alt: {
        fr: "Photo d’illustration : les makis de la réserve d’Anja",
        en: "Illustrative photo: the ring-tailed lemurs of the Anja reserve",
        it: "Foto illustrativa: i lemuri catta della riserva di Anja",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-relais-de-la-reine-isalo",
    slug: "relais-de-la-reine-isalo",
    category: "hotel",
    name: {
      fr: "Le Relais de la Reine de l'Isalo",
      en: "Le Relais de la Reine de l'Isalo",
      it: "Le Relais de la Reine de l'Isalo",
    },
    specialty: {
      fr: "Écolodge 4★ avec potager et verger bio, piscine naturelle & spa",
      en: "4-star eco-lodge with organic kitchen garden & orchard, natural pool & spa",
      it: "Eco-lodge 4 stelle con orto e frutteto biologico, piscina naturale e spa",
    },
    location: {
      region: "Ihorombe",
      townOrArea: "Ranohira (Isalo)",
      address: {
        fr: "Isalo, Ranohira 313",
        en: "Isalo, Ranohira 313",
        it: "Isalo, Ranohira 313",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/isalo2.jpg",
      alt: {
        fr: "Photo d’illustration : une piscine naturelle de l’Isalo",
        en: "Illustrative photo: a natural pool in Isalo",
        it: "Foto illustrativa: una piscina naturale dell’Isalo",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "circuit-du-grand-sud",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "hotel-isalo-ranch",
    slug: "isalo-ranch",
    category: "hotel",
    name: {
      fr: "Isalo Ranch",
      en: "Isalo Ranch",
      it: "Isalo Ranch",
    },
    specialty: {
      fr: "Bungalows face au massif de l'Isalo & carte renouvelée chaque jour",
      en: "Bungalows facing the Isalo massif & daily changing restaurant menu",
      it: "Bungalow di fronte al massiccio dell'Isalo e menù rinnovato ogni giorno",
    },
    location: {
      region: "Ihorombe",
      townOrArea: "Ranohira (Isalo)",
      address: {
        fr: "Ranohira, près du parc national de l'Isalo",
        en: "Ranohira, near Isalo National Park",
        it: "Ranohira, vicino al Parco Nazionale dell'Isalo",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/isaloland.jpg",
      alt: {
        fr: "Photo d’illustration : les plaines et falaises de l’Isalo",
        en: "Illustrative photo: the plains and cliffs of Isalo",
        it: "Foto illustrativa: le pianure e le falesie dell’Isalo",
      },
    },
    circuitSlugs: [
      "sud-et-rn7",
      "circuit-safari-en-voiture",
      "circuit-du-grand-sud",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-soleil-des-tsingy",
    slug: "soleil-des-tsingy",
    category: "hotel",
    name: {
      fr: "Soleil des Tsingy",
      en: "Soleil des Tsingy",
      it: "Soleil des Tsingy",
    },
    specialty: {
      fr: "Restaurant panoramique sur la canopée, pizzas au feu de bois & piscine à débordement",
      en: "Canopy-view restaurant, wood-fired pizzas & infinity pool",
      it: "Ristorante panoramico sulla foresta, pizze al forno a legna e piscina a sfioro",
    },
    location: {
      region: "Melaky",
      townOrArea: "Bekopaka (Tsingy de Bemaraha)",
      address: {
        fr: "Bekopaka, Tsingy de Bemaraha",
        en: "Bekopaka, Tsingy de Bemaraha",
        it: "Bekopaka, Tsingy di Bemaraha",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/tsingy.jpg",
      alt: {
        fr: "Photo d’illustration : les Tsingy de Bemaraha",
        en: "Illustrative photo: the Tsingy de Bemaraha",
        it: "Foto illustrativa: gli Tsingy de Bemaraha",
      },
    },
    circuitSlugs: [
      "baobab-et-tsingy",
      "circuit-du-grand-sud",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-orchidee-bemaraha",
    slug: "orchidee-du-bemaraha",
    category: "hotel",
    name: {
      fr: "Orchidée du Bemaraha",
      en: "Orchidée du Bemaraha",
      it: "Orchidée du Bemaraha",
    },
    specialty: {
      fr: "Cuisine franco-malgache (fruits de mer & zébu grillé) aux portes des Tsingy",
      en: "Franco-Malagasy cuisine (seafood & grilled zebu) at the gateway to the Tsingy",
      it: "Cucina franco-malgascia (frutti di mare e zebù alla griglia) alle porte degli Tsingy",
    },
    location: {
      region: "Melaky",
      townOrArea: "Bekopaka (Tsingy de Bemaraha)",
      address: {
        fr: "Bekopaka, à 10 min des billetteries des Tsingy",
        en: "Bekopaka, 10 min from the Tsingy park ticket office",
        it: "Bekopaka, a 10 min dalla biglietteria degli Tsingy",
      },
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/23parc-tsingy.jpg",
      alt: {
        fr: "Photo d’illustration : le parc des Tsingy de Bemaraha",
        en: "Illustrative photo: Tsingy de Bemaraha National Park",
        it: "Foto illustrativa: il parco degli Tsingy de Bemaraha",
      },
    },
    circuitSlugs: [
      "baobab-et-tsingy",
      "circuit-du-grand-sud",
      "voyage-sur-mesure-a-madagascar",
    ],
    alsoCategories: ["restaurant"],
    active: true,
  },
  {
    id: "hotel-eucalyptus-ampefy",
    slug: "hotel-restaurant-leucalyptus-ampefy",
    category: "hotel",
    alsoCategories: ["restaurant"],
    name: {
      fr: "Hôtel-restaurant L'Eucalyptus",
      en: "L'Eucalyptus Hotel & Restaurant",
      it: "Hotel-ristorante L'Eucalyptus",
    },
    specialty: {
      fr: "Hébergement et restauration à Ampefy, dans la région de l'Itasy",
      en: "Accommodation and dining in Ampefy, in the Itasy region",
      it: "Soggiorno e ristorazione ad Ampefy, nella regione di Itasy",
    },
    location: {
      region: "Itasy",
      townOrArea: "Ampefy",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/11-Ampefy.jpg",
      alt: {
        fr: "Photo d’illustration : les rapides et collines d’Ampefy",
        en: "Illustrative photo: the rapids and hills of Ampefy",
        it: "Foto illustrativa: le rapide e le colline di Ampefy",
      },
    },
    circuitSlugs: ["ampefy-et-la-cascade-lily", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
  {
    id: "hotel-la-vanille-manakara",
    slug: "la-vanille-manakara",
    category: "hotel",
    alsoCategories: ["restaurant"],
    name: {
      fr: "La Vanille",
      en: "La Vanille",
      it: "La Vanille",
    },
    specialty: {
      fr: "Hôtel et restaurant à Manakara, près du terminus de la ligne ferroviaire",
      en: "Hotel and restaurant in Manakara, near the railway line's terminus",
      it: "Hotel e ristorante a Manakara, vicino al capolinea della linea ferroviaria",
    },
    location: {
      region: "Vatovavy",
      townOrArea: "Manakara",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/9-manakara.jpg",
      alt: {
        fr: "Photo d’illustration : le canal des Pangalanes à Manakara",
        en: "Illustrative photo: the Pangalanes canal in Manakara",
        it: "Foto illustrativa: il canale dei Pangalanes a Manakara",
      },
    },
    circuitSlugs: ["train-manakara", "cote-est-et-lemuriens", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
  {
    id: "hotel-princesse-bora",
    slug: "princesse-bora-lodge-sainte-marie",
    category: "hotel",
    alsoCategories: ["restaurant"],
    name: {
      fr: "Princesse Bora Lodge & Spa",
      en: "Princesse Bora Lodge & Spa",
      it: "Princesse Bora Lodge & Spa",
    },
    specialty: {
      fr: "Hébergement et restauration sur l'île Sainte-Marie",
      en: "Accommodation and dining on Sainte-Marie Island",
      it: "Soggiorno e ristorazione sull'isola di Sainte-Marie",
    },
    location: {
      region: "Analanjirofo",
      townOrArea: "Île Sainte-Marie",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/9-Ile-Sainte-Marie-Madagascar.jpg",
      alt: {
        fr: "Photo d’illustration : une plage de l’île Sainte-Marie",
        en: "Illustrative photo: a beach on Île Sainte-Marie",
        it: "Foto illustrativa: una spiaggia dell’isola di Sainte-Marie",
      },
    },
    circuitSlugs: ["cote-est-et-lemuriens", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
  {
    id: "hotel-anjiamarango-nosy-be",
    slug: "anjiamarango-beach-resort-nosy-be",
    category: "hotel",
    name: {
      fr: "Anjiamarango Beach Resort",
      en: "Anjiamarango Beach Resort",
      it: "Anjiamarango Beach Resort",
    },
    specialty: {
      fr: "Hébergement sur la côte nord-ouest de Nosy Be",
      en: "Accommodation on Nosy Be's northwestern coast",
      it: "Soggiorno sulla costa nord-occidentale di Nosy Be",
    },
    location: {
      region: "Diana",
      townOrArea: "Nosy Be",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/7-nosy-be-madagascar.jpg",
      alt: {
        fr: "Photo d’illustration : les plages de Nosy Be",
        en: "Illustrative photo: the beaches of Nosy Be",
        it: "Foto illustrativa: le spiagge di Nosy Be",
      },
    },
    circuitSlugs: ["circuit-nord-et-nosibe", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
  {
    id: "hotel-andasibe-lemurs-lodge",
    slug: "andasibe-lemurs-lodge",
    category: "hotel",
    alsoCategories: ["restaurant"],
    name: {
      fr: "Andasibe Lemurs Lodge",
      en: "Andasibe Lemurs Lodge",
      it: "Andasibe Lemurs Lodge",
    },
    specialty: {
      fr: "Hébergement et restaurant à Andasibe",
      en: "Accommodation and restaurant in Andasibe",
      it: "Soggiorno e ristorante ad Andasibe",
    },
    location: {
      region: "Alaotra-Mangoro",
      townOrArea: "Andasibe",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/lemurs-of-andasibe.jpg",
      alt: {
        fr: "Photo d’illustration : un vari noir et blanc d’Andasibe",
        en: "Illustrative photo: a black-and-white ruffed lemur in Andasibe",
        it: "Foto illustrativa: un vari bianco e nero ad Andasibe",
      },
    },
    circuitSlugs: [
      "andasibe-et-ses-lemuriens",
      "cote-est-et-lemuriens",
      "circuit-safari-en-voiture",
      "birding-tour-madagascar",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "restaurant-la-capannina-morondava",
    slug: "la-capannina-morondava",
    category: "restaurant",
    name: {
      fr: "La Capannina",
      en: "La Capannina",
      it: "La Capannina",
    },
    specialty: {
      fr: "Restaurant à Morondava, étape avant ou après l'allée des Baobabs",
      en: "Restaurant in Morondava, before or after a visit to the Avenue of the Baobabs",
      it: "Ristorante a Morondava, prima o dopo una visita al Viale dei Baobab",
    },
    location: {
      region: "Menabe",
      townOrArea: "Morondava",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/7baobabsunset.jpg",
      alt: {
        fr: "Photo d’illustration : les baobabs de Morondava au coucher du soleil",
        en: "Illustrative photo: the baobabs of Morondava at sunset",
        it: "Foto illustrativa: i baobab di Morondava al tramonto",
      },
    },
    circuitSlugs: [
      "baobab-et-tsingy",
      "circuit-du-grand-sud",
      "voyage-sur-mesure-a-madagascar",
    ],
    active: true,
  },
  {
    id: "restaurant-alta-marea-nosy-be",
    slug: "alta-marea-restaurant-nosy-be",
    category: "restaurant",
    name: {
      fr: "Alta Marea Restaurant",
      en: "Alta Marea Restaurant",
      it: "Alta Marea Restaurant",
    },
    specialty: {
      fr: "Restaurant italien à Nosy Be",
      en: "Italian restaurant in Nosy Be",
      it: "Ristorante italiano a Nosy Be",
    },
    location: {
      region: "Diana",
      townOrArea: "Nosy Be",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/16nosibebeach.jpg",
      alt: {
        fr: "Photo d’illustration : une plage de Nosy Be",
        en: "Illustrative photo: a beach on Nosy Be",
        it: "Foto illustrativa: una spiaggia di Nosy Be",
      },
    },
    circuitSlugs: ["circuit-nord-et-nosibe", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
  {
    id: "restaurant-chez-gregoire-nosy-be",
    slug: "chez-gregoire-andilana-nosy-be",
    category: "restaurant",
    name: {
      fr: "Restaurant Chez Grégoire",
      en: "Chez Grégoire Restaurant",
      it: "Ristorante Chez Grégoire",
    },
    specialty: {
      fr: "Restaurant à Andilana, sur la côte ouest de Nosy Be",
      en: "Restaurant in Andilana, on Nosy Be's west coast",
      it: "Ristorante ad Andilana, sulla costa occidentale di Nosy Be",
    },
    location: {
      region: "Diana",
      townOrArea: "Andilana, Nosy Be",
    },
    media: {
      logoUrl: "",
      imageUrl: "/sary/5-Nosibe-Archipelago.jpg",
      alt: {
        fr: "Photo d’illustration : l’archipel de Nosy Be",
        en: "Illustrative photo: the Nosy Be archipelago",
        it: "Foto illustrativa: l’arcipelago di Nosy Be",
      },
    },
    circuitSlugs: ["circuit-nord-et-nosibe", "voyage-sur-mesure-a-madagascar"],
    active: true,
  },
];

/** Ancienne adresse d'un circuit (listes de ce fichier) → adresse de sa page Sanity. */
export const CURATED_TO_SANITY_SLUG: Record<string, string> = {
  "ampefy-et-la-cascade-lily": "ampefy-et-la-campagne",
  "andasibe-et-ses-lemuriens": "lemuriens-et-circuit-vers-l-est",
  "circuit-du-grand-sud": "voyage-hors-route-et-baobabs",
  "birding-tour-madagascar": "birding-tour",
  "voyage-sur-mesure-a-madagascar": "sur-mesure",
};

export function getCarouselItemsForCircuit(
  circuitSlug?: string,
  categoryFilter?: CarouselCategory | "all"
): CarouselItem[] {
  return ANABO_CAROUSEL_ITEMS.filter((item) => {
    if (!item.active) return false;
    if (
      categoryFilter &&
      categoryFilter !== "all" &&
      item.category !== categoryFilter &&
      !item.alsoCategories?.includes(categoryFilter)
    ) {
      return false;
    }
    if (!circuitSlug) return true;
    return item.circuitSlugs.some((slug) => slug === circuitSlug || CURATED_TO_SANITY_SLUG[slug] === circuitSlug);
  });
}