'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { CONTACT_SOURCES, CONTACT_SOURCE_LABELS, SERVICE_TYPES, SERVICE_TYPE_LABELS, type ContactSource, type ServiceType } from '@/lib/commercial'
import { updateQuoteCommercialAction, type CommercialState } from '@/lib/commercial-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
      {pending ? 'Enregistrement…' : 'Enregistrer'}
    </button>
  )
}

/** Type de prestation et origine du contact (modifiables par l’équipe). */
export function QuoteCommercialForm({ quoteId, serviceType, contactSource, sourceDetail }: { quoteId: string; serviceType: ServiceType; contactSource: ContactSource; sourceDetail: string | null }) {
  const [state, action] = useFormState<CommercialState, FormData>(updateQuoteCommercialAction, { error: null })
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <label className="block text-sm font-medium text-gray-700">
        Type de prestation
        <select key={serviceType} name="serviceType" defaultValue={serviceType} className={input}>
          {SERVICE_TYPES.map((value) => <option key={value} value={value}>{SERVICE_TYPE_LABELS[value].fr}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium text-gray-700">
        Origine du contact
        <select key={contactSource} name="contactSource" defaultValue={contactSource} className={input}>
          {CONTACT_SOURCES.map((value) => <option key={value} value={value}>{CONTACT_SOURCE_LABELS[value]}</option>)}
        </select>
      </label>
      <label className="block text-sm font-medium text-gray-700">
        Précision (facultatif)
        <input name="sourceDetail" defaultValue={sourceDetail || ''} maxLength={191} placeholder="Ex. recommandé par M. Rakoto, salon du tourisme…" className={input} />
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{state.ok}</p>}
      <Submit />
    </form>
  )
}
