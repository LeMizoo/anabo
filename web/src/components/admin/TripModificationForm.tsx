'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { modifyTripAction, type TripModificationKind, type TripModificationState } from '@/lib/trip-modification'

type Props = {
  quoteId: string
  kind: TripModificationKind
  circuits: { slug: string; title: string }[]
  current: { circuitSlug: string | null; startDate: string; endDate: string; totalAmount: number | null; currency: string }
}

const RULES: Record<TripModificationKind, { title: string; text: string; check?: { name: string; label: string } }> = {
  AVANT_ACCEPTATION: {
    title: 'Avant l’acceptation du devis',
    text: 'Modification libre : le devis est simplement mis à jour, le client l’acceptera ensuite.',
  },
  FORCE_MAJEURE: {
    title: 'Devis accepté, avant le départ : force majeure uniquement',
    text: 'Le client doit ensuite accepter la modification depuis son lien de suivi. La première acceptation reste la référence du délai d’annulation.',
    check: { name: 'forceMajeure', label: 'Je confirme qu’il s’agit d’un cas de force majeure.' },
  },
  PENDANT_SEJOUR: {
    title: 'Pendant le séjour : accord commun uniquement',
    text: 'Changement possible seulement sur accord commun entre Vonjy et le client. Le client confirme depuis son lien de suivi.',
    check: { name: 'mutualAgreement', label: 'Je confirme l’accord commun avec le client pour ce changement.' },
  },
}

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
      {pending ? 'Enregistrement…' : 'Valider la modification'}
    </button>
  )
}

/** Formulaire réservé au SUPER_ADMIN : modification du circuit, des dates et du montant. */
export function TripModificationForm({ quoteId, kind, circuits, current }: Props) {
  const [state, action] = useFormState<TripModificationState, FormData>(modifyTripAction, { error: null })
  const rule = RULES[kind]
  const input = 'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="quoteId" value={quoteId} />
      <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950">
        <p className="font-semibold">{rule.title}</p>
        <p className="mt-1">{rule.text}</p>
      </div>
      <label className="block text-sm font-medium text-gray-700">
        Circuit
        <select name="circuit" defaultValue="" className={input}>
          <option value="">Inchangé ({circuits.find((c) => c.slug === current.circuitSlug)?.title || current.circuitSlug || 'sur mesure'})</option>
          {circuits.map((circuit) => (
            <option key={circuit.slug} value={`${circuit.slug}|${circuit.title}`}>{circuit.title}</option>
          ))}
          <option value="sur-mesure|Voyage sur mesure">Voyage sur mesure</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-sm font-medium text-gray-700">
          Départ
          <input type="date" name="startDate" defaultValue={current.startDate} className={input} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Retour
          <input type="date" name="endDate" defaultValue={current.endDate} className={input} />
        </label>
        <label className="col-span-2 block text-sm font-medium text-gray-700">
          Montant total ({current.currency})
          <input type="number" min={0} step={1} name="totalAmount" defaultValue={current.totalAmount ?? ''} className={input} />
        </label>
      </div>
      <label className="block text-sm font-medium text-gray-700">
        Motif (visible par le client)
        <textarea name="reason" required minLength={10} rows={3} className={input} placeholder="Ex. route RN35 coupée par un cyclone : passage par Antsirabe – Ranomafana." />
      </label>
      {rule.check && (
        <label className="flex items-start gap-2 text-sm text-gray-800">
          <input type="checkbox" name={rule.check.name} required className="mt-0.5 h-4 w-4 accent-[#D2540F]" />
          {rule.check.label}
        </label>
      )}
      <p className="text-xs text-gray-500">Le montant dû peut changer : l’acompte déjà reçu reste acquis et la différence est reportée sur le solde. Pensez à mettre à jour la ventilation (location, indemnité, autres frais).</p>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{state.ok}</p>}
      <Submit />
    </form>
  )
}
