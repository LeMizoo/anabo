import { CheckCircle2, Circle } from 'lucide-react'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { saveRequestChecksAction } from '@/lib/quote-programme-actions'
import type { ChecklistItem } from '@/lib/request-checklist'
import type { RequestedDuration } from '@/lib/quote-programme-shared'

type Props = {
  quoteId: string
  items: ChecklistItem[]
  /** Jours demandés retenus pour la comparaison (saisis, dates ou message) */
  requested: RequestedDuration
  /** La table QuoteProgramme manque (script 0028) : rien ne peut être enregistré */
  tableMissing: boolean
}

/**
 * « Honorer la demande » : chaque souhait du client face à notre proposition.
 * Vert : honoré (vérifié par la plateforme ou coché par l'équipe) ; orange : à faire.
 */
export function QuoteRequestChecklist({ quoteId, items, requested, tableMissing }: Props) {
  const done = items.filter((i) => i.ok).length
  const all = done === items.length
  return (
    <section id="honorer" className="scroll-mt-24 rounded-xl border-2 border-accent/30 bg-white p-6 text-sm shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Honorer la demande</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${all ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-900'}`}>
          {done} / {items.length} point{items.length > 1 ? 's' : ''} honoré{done > 1 ? 's' : ''}
        </span>
      </div>
      <p className="mb-4 mt-1 text-xs text-gray-500">
        Chaque souhait du client, face à ce que nous lui proposons. Les points se vérifient tout seuls quand la fiche le permet ; cochez les autres une fois faits.
      </p>
      <form action={saveRequestChecksAction}>
        <input type="hidden" name="quoteId" value={quoteId} />
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
          {items.map((item) => (
            <li key={item.key} className={`grid gap-2 p-3 sm:grid-cols-[1.5rem_11rem_1fr] sm:items-start ${item.ok ? 'bg-green-50/50' : ''}`}>
              {item.ok
                ? <CheckCircle2 className="h-5 w-5 text-green-700" aria-label="Honoré" />
                : <Circle className="h-5 w-5 text-amber-600" aria-label="À faire" />}
              <span className="font-semibold text-gray-900">{item.label}</span>
              <div className="space-y-1.5">
                <p className="text-gray-700"><span className="text-xs uppercase tracking-wide text-gray-500">Demandé :</span> {item.asked}</p>
                {item.key === 'duree' && (
                  <label className="flex flex-wrap items-center gap-2 text-gray-800">
                    <span className="text-xs font-semibold">Jours demandés par le client</span>
                    <input
                      type="number"
                      name="requestedDays"
                      min={1}
                      max={90}
                      defaultValue={requested?.days ?? ''}
                      disabled={tableMissing}
                      className="w-20 rounded-lg border border-gray-300 px-2 py-1 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                    {requested && requested.source !== 'saisie' && <span className="text-xs text-gray-500">proposé : {requested.detail}, enregistrez pour confirmer</span>}
                  </label>
                )}
                {item.manual ? (
                  <label className="flex items-start gap-2 text-gray-800">
                    <input type="checkbox" name={`check_${item.key}`} defaultChecked={item.ok} disabled={tableMissing} className="mt-0.5 h-4 w-4" />
                    <span><span className="text-xs uppercase tracking-wide text-gray-500">Proposé :</span> {item.answer}</span>
                  </label>
                ) : (
                  <p className={item.ok ? 'text-green-900' : 'text-amber-900'}><span className="text-xs uppercase tracking-wide text-gray-500">Proposé :</span> {item.answer}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
        {tableMissing ? (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-amber-900">Enregistrement impossible : lancez d’abord le script 0028_quote_programme_phpmyadmin.sql dans phpMyAdmin.</p>
        ) : (
          <div className="mt-3 flex justify-end">
            <FormSubmitButton label="Enregistrer" pendingLabel="Enregistrement…" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
          </div>
        )}
      </form>
    </section>
  )
}
