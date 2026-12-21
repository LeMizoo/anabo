/**
 * Coordonnées officielles (validées le 25/11/2026, rôles précisés par Vonjy le 17/12/2026).
 * - Plateforme : contact@anabo.mg (adresse générale, expéditeur des e-mails Resend) et WhatsApp +261 34 14 914 54.
 * - Vonjy, chauffeur-guide : mytrip.mada@gmail.com et téléphone +261 32 99 298 60.
 * - Adresse : « Itaosy Antananarivo 102 - Madagascar » (partout, Réglages Sanity compris).
 * Les valeurs des Paramètres du site (Sanity) sont prioritaires ; celles-ci servent de repli
 * et d'unique source pour les e-mails automatiques.
 */
export const OFFICIAL_CONTACT = {
  companyName: 'ANABO Roadtrip Madagascar',
  companyEmail: 'contact@anabo.mg',
  driverGuideName: 'Vonjy',
  driverGuideEmail: 'mytrip.mada@gmail.com',
  driverGuidePhone: '+261 32 99 298 60',
  whatsapp: '+261 34 14 914 54',
  address: 'Itaosy Antananarivo 102 - Madagascar',
} as const

/** Identité légale de l'entreprise (pages juridiques). */
export const LEGAL_IDENTITY = {
  name: 'ANABO Roadtrip Madagascar',
  legalName: 'Société Individuelle',
  activity: 'Location de véhicules avec chauffeur-guide et organisation de circuits touristiques à Madagascar.',
  commercialDescription: 'Madagascar Car Rental with Driver-Guide - Malagasy Company',
  address: 'Itaosy Antananarivo 102 - Madagascar',
  /** WhatsApp de la plateforme */
  phone: '+261 34 14 914 54',
  /** E-mail de la plateforme */
  email: 'contact@anabo.mg',
  mainDomain: 'https://anabo.mg',
  website: 'https://roadtrip.anabo.mg',
  domainAlias: 'https://madagascar-roadtrip.anabo.mg',
  nif: '2000644400',
  stat: '11 2011 0 06 705',
  host: 'Simafri (Madagascar)',
} as const

export const phoneDigits =(value: string) => value.replace(/\D/g, '')
/** Lien tel: au format international (+261…). */
export const telHref = (value: string) => `tel:+${phoneDigits(value)}`
/** Lien WhatsApp (wa.me attend uniquement des chiffres). */
export const whatsappHref = (value: string) => `https://wa.me/${phoneDigits(value)}`
