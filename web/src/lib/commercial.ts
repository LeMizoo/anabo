/**
 * Architecture commerciale (phase 3) : type de prestation et origine du contact des demandes.
 * Valeurs stockées en texte (colonnes facultatives) : les demandes antérieures restent valides.
 */

export const SERVICE_TYPES = ['CIRCUIT', 'SUR_MESURE', 'LOCATION_CHAUFFEUR', 'TRANSFERT', 'AUTRE'] as const
export type ServiceType = (typeof SERVICE_TYPES)[number]

export const CONTACT_SOURCES = ['SITE', 'WHATSAPP', 'TELEPHONE', 'EMAIL', 'DIRECT', 'RECOMMANDATION', 'AUTRE'] as const
export type ContactSource = (typeof CONTACT_SOURCES)[number]

export const SERVICE_TYPE_LABELS: Record<ServiceType, { fr: string; en: string; it: string }> = {
  CIRCUIT: { fr: 'Circuit', en: 'Tour', it: 'Circuito' },
  SUR_MESURE: { fr: 'Voyage sur mesure', en: 'Tailor-made trip', it: 'Viaggio su misura' },
  LOCATION_CHAUFFEUR: { fr: 'Location de voiture avec chauffeur', en: 'Car rental with driver', it: 'Noleggio auto con autista' },
  TRANSFERT: { fr: 'Transfert', en: 'Transfer', it: 'Transfer' },
  AUTRE: { fr: 'Autre demande', en: 'Other request', it: 'Altra richiesta' },
}

export const CONTACT_SOURCE_LABELS: Record<ContactSource, string> = {
  SITE: 'Site internet',
  WHATSAPP: 'WhatsApp',
  TELEPHONE: 'Téléphone',
  EMAIL: 'E-mail',
  DIRECT: 'Contact direct',
  RECOMMANDATION: 'Recommandation',
  AUTRE: 'Autre',
}

export const isServiceType = (value: unknown): value is ServiceType => SERVICE_TYPES.includes(value as ServiceType)
export const isContactSource = (value: unknown): value is ContactSource => CONTACT_SOURCES.includes(value as ContactSource)

/** Type effectif : valeur enregistrée, sinon déduit du circuit et du véhicule (demandes antérieures). */
export function effectiveServiceType(quote: { serviceType?: string | null; circuitSlug?: string | null; vehicleCode?: string | null }): ServiceType {
  if (isServiceType(quote.serviceType)) return quote.serviceType
  if (quote.circuitSlug === 'sur-mesure') return 'SUR_MESURE'
  if (quote.circuitSlug) return 'CIRCUIT'
  if (quote.vehicleCode) return 'LOCATION_CHAUFFEUR'
  return 'AUTRE'
}

/** Origine effective : valeur enregistrée, sinon le site internet. */
export function effectiveContactSource(quote: { contactSource?: string | null }): ContactSource {
  return isContactSource(quote.contactSource) ? quote.contactSource : 'SITE'
}

/** Filtres Prisma tenant compte des demandes antérieures (colonnes vides = valeurs déduites). */
export function serviceTypeWhere(type: ServiceType) {
  switch (type) {
    case 'SUR_MESURE':
      return { OR: [{ serviceType: 'SUR_MESURE' }, { serviceType: null, circuitSlug: 'sur-mesure' }] }
    case 'CIRCUIT':
      return { OR: [{ serviceType: 'CIRCUIT' }, { serviceType: null, circuitSlug: { not: null }, NOT: { circuitSlug: 'sur-mesure' } }] }
    case 'LOCATION_CHAUFFEUR':
      return { OR: [{ serviceType: 'LOCATION_CHAUFFEUR' }, { serviceType: null, circuitSlug: null, vehicleCode: { not: null } }] }
    case 'AUTRE':
      return { OR: [{ serviceType: 'AUTRE' }, { serviceType: null, circuitSlug: null, vehicleCode: null }] }
    default:
      return { serviceType: type }
  }
}

export function contactSourceWhere(source: ContactSource) {
  return source === 'SITE' ? { OR: [{ contactSource: 'SITE' }, { contactSource: null }] } : { contactSource: source }
}
