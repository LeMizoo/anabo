/**
 * Page Tripadvisor d'Anabo Roadtrip (adresse donnée par Vonjy le 18/12/2026).
 * NEXT_PUBLIC_TRIPADVISOR_URL, si elle est renseignée au build, la remplace.
 */
export const TRIPADVISOR_URL =
  process.env.NEXT_PUBLIC_TRIPADVISOR_URL ||
  'https://www.tripadvisor.com/Attraction_Review-g293809-d34127456-Reviews-Anabo_Roadtrip_Madagascar-Antananarivo_Antananarivo_Province.html'

/** Petit mot de Vonjy, affiché avec le lien vers ses avis Tripadvisor. */
export const VONJY_WORD = {
  fr: { quote: 'Invités au départ, amis à la fin !', link: 'Lire les avis sur Tripadvisor' },
  en: { quote: 'Guests at the start, friends at the end!', link: 'Read the reviews on Tripadvisor' },
  it: { quote: 'Ospiti alla partenza, amici all’arrivo!', link: 'Leggete le recensioni su Tripadvisor' },
} as const

export type VonjyWordLang = keyof typeof VONJY_WORD
export const vonjyWord = (locale: string) => VONJY_WORD[(locale in VONJY_WORD ? locale : 'fr') as VonjyWordLang]
