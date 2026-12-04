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
 */
export function legacyDepositAmount(
  quote: { depositPaidAt: Date | null },
  activePayments: { kind: string }[],
  deposit: number | null,
) {
  if (!quote.depositPaidAt || deposit === null) return 0
  return activePayments.some((p) => p.kind === 'ACOMPTE') ? 0 : deposit
}
