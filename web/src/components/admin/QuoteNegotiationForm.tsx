'use client'

import { useState } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { Save } from 'lucide-react'
import { negotiatedTotal } from '@/lib/crm'
import { saveQuoteNegotiationAction, type CrmState } from '@/lib/crm-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
      <Save className="h-4 w-4" aria-hidden="true" />
      {pending ? 'Enregistrement…' : 'Enregistrer'}
    </button>
  )
}

const toNumber = (value: string) => {
  const n = Number(value.replace(/[\s  ]/g, '').replace(',', '.'))
  return value.trim() && Number.isFinite(n) ? n : null
}

/** Prix proposé, remise accordée et motif ; le montant final du devis reste « Montant total ». */
export function QuoteNegotiationForm({ quoteId, currency, proposedAmount, discountAmount, discountReason, quoteTotalAmount }: {
  quoteId: string
  currency: string
  proposedAmount: number | null
  discountAmount: number | null
  discountReason: string | null
  quoteTotalAmount: number | null
}) {
  const [state, action] = useFormState<CrmState, FormData>(saveQuoteNegotiationAction, { error: null })
  const [proposed, setProposed] = useState(proposedAmount?.toString() ?? '')
  const [discount, setDiscount] = useState(discountAmount?.toString() ?? '')
  const final = negotiatedTotal(toNumber(proposed), toNumber(discount))
  const format = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-gray-700">
          Prix proposé ({currency})
          <input name="proposedAmount" inputMode="numeric" value={proposed} onChange={(e) => setProposed(e.target.value)} placeholder="Ex. 1450" className={input} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Remise accordée ({currency})
          <input name="discountAmount" inputMode="numeric" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Ex. 100" className={input} />
        </label>
      </div>
      <label className="block text-sm font-medium text-gray-700">
        Motif de la remise
        <input name="discountReason" defaultValue={discountReason || ''} maxLength={191} placeholder="Ex. client fidèle, groupe de 6, départ en saison verte…" className={input} />
      </label>
      {final !== null && (
        <p className="rounded-lg bg-gray-50 p-2 text-sm text-gray-700">
          Prix après remise : <strong>{format(final)}</strong>
          {quoteTotalAmount !== null && quoteTotalAmount !== final && <> · montant actuel du devis : {format(quoteTotalAmount)}</>}
        </p>
      )}
      <label className="flex items-start gap-2 text-sm text-gray-700">
        <input type="checkbox" name="applyToTotal" className="mt-1 accent-accent" />
        <span>Reporter le prix après remise comme <strong>montant total du devis</strong> (base de l’acompte et de la comptabilité).</span>
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{state.ok}</p>}
      <Submit />
    </form>
  )
}
