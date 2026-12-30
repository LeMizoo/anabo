'use client'

import { useEffect, useRef } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { Plus } from 'lucide-react'
import { PAYMENT_KINDS, PAYMENT_KIND_LABELS } from '@/lib/payments'
import { addQuotePaymentAction, type PaymentState } from '@/lib/payment-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
      <Plus className="h-4 w-4" aria-hidden="true" />
      {pending ? 'Enregistrement…' : 'Enregistrer le paiement'}
    </button>
  )
}

/** Nouveau paiement : montant dans la devise du devis, montant encaissé (Ariary…) facultatif. */
export function QuotePaymentForm({ quoteId, currency, suggestedKind, suggestedAmount, hasEmail }: {
  quoteId: string
  currency: string
  suggestedKind: string
  suggestedAmount: number | null
  hasEmail: boolean
}) {
  const [state, action] = useFormState<PaymentState, FormData>(addQuotePaymentAction, { error: null })
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state])
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  const today = new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10)
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium text-gray-700">
          Nature
          <select key={suggestedKind} name="kind" defaultValue={suggestedKind} className={input}>
            {PAYMENT_KINDS.map((k) => <option key={k} value={k}>{PAYMENT_KIND_LABELS[k]}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Montant ({currency}) *
          <input name="amount" required inputMode="numeric" defaultValue={suggestedAmount ?? ''} className={input} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Date du paiement
          <input type="date" name="paidAt" defaultValue={today} max={today} className={input} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium text-gray-700">
          Référence Mobile Money
          <input name="reference" maxLength={120} placeholder="Ex. MP241204.1530.A12345" className={input} />
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-2 sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700">
            Montant encaissé, si autre devise (ex. Ariary)
            <input name="receivedAmount" inputMode="numeric" placeholder="facultatif" className={input} />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Devise
            <select name="receivedCurrency" defaultValue="MGA" className={input}>
              <option value="MGA">MGA</option>
              <option value="EUR">EUR</option>
              <option value="USD">USD</option>
            </select>
          </label>
        </div>
      </div>
      <label className="block text-sm font-medium text-gray-700">
        Note (imprimée sur le reçu)
        <input name="note" maxLength={500} placeholder="facultatif" className={input} />
      </label>
      <label className={`flex items-center gap-2 text-sm ${hasEmail ? 'text-gray-700' : 'text-gray-500'}`}>
        <input type="checkbox" name="sendEmail" defaultChecked={hasEmail} disabled={!hasEmail} className="accent-accent" />
        Envoyer le reçu PDF au client par e-mail{hasEmail ? '' : ' (client sans e-mail : envoyez le reçu par WhatsApp)'}
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{state.ok}</p>}
      <Submit />
    </form>
  )
}
