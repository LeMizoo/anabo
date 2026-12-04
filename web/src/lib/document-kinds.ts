/** Documents des demandes (phase 5) : natures, libellés FR/EN/IT et limites. */
export const DOCUMENT_KINDS = ['PREUVE_PAIEMENT', 'PASSEPORT', 'BILLET', 'FACTURE', 'AUTRE'] as const
export type DocumentKind = (typeof DOCUMENT_KINDS)[number]

export const DOCUMENT_KIND_LABELS: Record<DocumentKind, { fr: string; en: string; it: string }> = {
  PREUVE_PAIEMENT: { fr: 'Preuve de paiement', en: 'Proof of payment', it: 'Prova di pagamento' },
  PASSEPORT: { fr: 'Passeport / pièce d’identité', en: 'Passport / ID', it: 'Passaporto / documento d’identità' },
  BILLET: { fr: 'Billet d’avion', en: 'Flight ticket', it: 'Biglietto aereo' },
  FACTURE: { fr: 'Facture', en: 'Invoice', it: 'Fattura' },
  AUTRE: { fr: 'Autre document', en: 'Other document', it: 'Altro documento' },
}

/** Natures proposées au client (la facture est un document de l'équipe). */
export const CLIENT_DOCUMENT_KINDS: DocumentKind[] = ['PREUVE_PAIEMENT', 'PASSEPORT', 'BILLET', 'AUTRE']

export const MAX_DOCUMENT_SIZE = 8 * 1024 * 1024
export const ACCEPTED_DOCUMENT_TYPES = 'application/pdf,image/jpeg,image/png,image/webp,image/heic,.heic,.pdf,.jpg,.jpeg,.png,.webp'
/** Nombre maximal de documents déposés par le client sur une demande. */
export const MAX_CLIENT_DOCUMENTS = 20

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`
}
