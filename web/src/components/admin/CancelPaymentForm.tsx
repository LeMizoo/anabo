'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { cancelQuotePaymentAction, type PaymentState } from '@/lib/payment-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
      {pending ? '…' : 'Confirmer l’annulation'}
    </button>
  )
}

/** Annulation d'un paiement saisi par erreur (super admin), avec motif. */
export function CancelPaymentForm({ paymentId, receiptNumber }: { paymentId: string; receiptNumber: string }) {
  const [state, action] = useFormState<PaymentState, FormData>(cancelQuotePaymentAction, { error: null })
  if (state.ok) return <p role="status" className="mt-1 text-xs text-green-800">{state.ok}</p>
  return (
    <details className="mt-1">
      <summary className="cursor-pointer text-xs text-gray-500 hover:text-red-700">Annuler</summary>
      <form action={action} className="mt-2 flex flex-wrap items-center gap-2">
        <input type="hidden" name="paymentId" value={paymentId} />
        <input name="reason" required minLength={3} maxLength={191} placeholder={`Motif (reçu ${receiptNumber})`} className="min-w-0 flex-1 rounded-lg border border-gray-300 px-2 py-1 text-xs" />
        <Submit />
        {state.error && <p role="alert" className="w-full text-xs text-red-700">{state.error}</p>}
      </form>
    </details>
  )
}
