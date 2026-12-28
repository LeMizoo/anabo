/** Paiements multiples (phase 5) : natures et libellés. */
export const PAYMENT_KINDS = ['ACOMPTE', 'SOLDE', 'AUTRE'] as const
export type PaymentKind = (typeof PAYMENT_KINDS)[number]

export const PAYMENT_KIND_LABELS: Record<PaymentKind, string> = {
  ACOMPTE: 'Acompte',
  SOLDE: 'Solde',
  AUTRE: 'Autre paiement',
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  MOBILE_MONEY: 'Mobile Money',
}

/**
 * Acompte coché avant l'arrivée des paiements détaillés (case « Acompte reçu » sans paiement « Acompte » enregistré) :
 * il est compté comme déjà payé pour ne pas réclamer deux fois l'acompte.
 * Quand la case a été cochée par un paiement enregistré (même date : depositPaidAt = paidAt), l'argent est déjà dans
 * ce paiement, quelle que soit sa nature : rien n'est ajouté, même s'il est annulé ensuite.
 * `payments` : tous les paiements de la demande, annulés compris.
 */
export function legacyDepositAmount(
  quote: { depositPaidAt: Date | null },
  payments: { kind: string; paidAt: Date; cancelledAt: Date | null }[],
  deposit: number | null,
) {
  if (!quote.depositPaidAt || deposit === null) return 0
  const checkedAt = quote.depositPaidAt.getTime()
  return payments.some((p) => (p.kind === 'ACOMPTE' && !p.cancelledAt) || p.paidAt.getTime() === checkedAt) ? 0 : deposit
}
