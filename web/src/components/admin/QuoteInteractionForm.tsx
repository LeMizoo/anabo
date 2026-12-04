'use client'

import { useEffect, useRef } from 'react'
import { useFormState, useFormStatus } from 'react-dom'
import { MessageSquarePlus } from 'lucide-react'
import { INTERACTION_CHANNELS, INTERACTION_CHANNEL_LABELS, INTERACTION_DIRECTIONS, INTERACTION_DIRECTION_LABELS } from '@/lib/crm'
import { addQuoteInteractionAction, type CrmState } from '@/lib/crm-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
      <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
      {pending ? 'Ajout…' : 'Ajouter au journal'}
    </button>
  )
}

/** Ajout d'un échange au journal (WhatsApp, téléphone, e-mail, rencontre…). */
export function QuoteInteractionForm({ quoteId, defaultChannel = 'WHATSAPP' }: { quoteId: string; defaultChannel?: string }) {
  const [state, action] = useFormState<CrmState, FormData>(addQuoteInteractionAction, { error: null })
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state.ok) formRef.current?.reset()
  }, [state])
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="quoteId" value={quoteId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-gray-700">
          Canal
          <select name="channel" defaultValue={defaultChannel} className={input}>
            {INTERACTION_CHANNELS.map((value) => <option key={value} value={value}>{INTERACTION_CHANNEL_LABELS[value]}</option>)}
          </select>
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Date et heure <span className="font-normal text-gray-500">(vide = maintenant)</span>
          <input type="datetime-local" name="occurredAt" className={input} />
        </label>
      </div>
      <fieldset className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700">
        <legend className="sr-only">Sens de l’échange</legend>
        {INTERACTION_DIRECTIONS.map((value, index) => (
          <label key={value} className="inline-flex items-center gap-2">
            <input type="radio" name="direction" value={value} defaultChecked={index === 0} className="accent-accent" />
            {INTERACTION_DIRECTION_LABELS[value]}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-medium text-gray-700">
        Résumé
        <textarea name="summary" required minLength={3} maxLength={4000} rows={3} placeholder="Ex. le client souhaite décaler son départ d’une semaine ; je lui envoie une nouvelle proposition demain." className={input} />
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 p-2 text-sm text-green-800">{state.ok}</p>}
      <Submit />
    </form>
  )
}
