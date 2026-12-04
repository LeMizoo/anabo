/**
 * Suivi client (phase 4) : journal des échanges, dossiers saisis par l'équipe, vue clients.
 * Valeurs stockées en texte : aucune contrainte de base de données supplémentaire.
 */

export const INTERACTION_CHANNELS = ['WHATSAPP', 'TELEPHONE', 'EMAIL', 'RENCONTRE', 'AUTRE'] as const
export type InteractionChannel = (typeof INTERACTION_CHANNELS)[number]

export const INTERACTION_CHANNEL_LABELS: Record<InteractionChannel, string> = {
  WHATSAPP: 'WhatsApp',
  TELEPHONE: 'Téléphone',
  EMAIL: 'E-mail',
  RENCONTRE: 'Rencontre',
  AUTRE: 'Autre',
}

export const INTERACTION_DIRECTIONS = ['ENTRANT', 'SORTANT'] as const
export type InteractionDirection = (typeof INTERACTION_DIRECTIONS)[number]

export const INTERACTION_DIRECTION_LABELS: Record<InteractionDirection, string> = {
  ENTRANT: 'Le client nous a contactés',
  SORTANT: 'Nous avons contacté le client',
}

export const isInteractionChannel = (value: unknown): value is InteractionChannel =>
  INTERACTION_CHANNELS.includes(value as InteractionChannel)
export const isInteractionDirection = (value: unknown): value is InteractionDirection =>
  INTERACTION_DIRECTIONS.includes(value as InteractionDirection)

/** Canal du premier échange déduit de l'origine du contact d'un dossier saisi à la main. */
export function channelForSource(source: string): InteractionChannel {
  if (source === 'WHATSAPP') return 'WHATSAPP'
  if (source === 'TELEPHONE') return 'TELEPHONE'
  if (source === 'EMAIL') return 'EMAIL'
  if (source === 'DIRECT') return 'RENCONTRE'
  return 'AUTRE'
}

/** Téléphone réduit à ses chiffres (numéro malgache local 03x… → 2613x…). */
export function phoneKey(phone: string | null | undefined) {
  const digits = (phone || '').replace(/\D/g, '').replace(/^00/, '')
  if (/^0[23]\d{8}$/.test(digits)) return `261${digits.slice(1)}`
  return digits
}

/**
 * Clé d'un client : e-mail (en minuscules) s'il existe, sinon téléphone.
 * Encodée dans l'URL de la fiche client : « e:adresse » ou « t:chiffres ».
 */
export function clientKey(quote: { email?: string | null; phone?: string | null }) {
  const email = (quote.email || '').trim().toLowerCase()
  if (email) return `e:${email}`
  const phone = phoneKey(quote.phone)
  return phone ? `t:${phone}` : ''
}

/** Montant final suggéré après négociation (prix proposé − remise), jamais négatif. */
export function negotiatedTotal(proposed: number | null | undefined, discount: number | null | undefined) {
  if (typeof proposed !== 'number') return null
  return Math.max(0, proposed - (typeof discount === 'number' ? discount : 0))
}
