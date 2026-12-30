'use client'

import { useEffect, useState, useTransition } from 'react'
import { updateQuoteStatus } from '@/app/admin/actions'
import { QuoteStatus } from '@/generated/prisma/enums'
import { AlertCircle, Loader2 } from 'lucide-react'
import { QUOTE_STATUSES } from '@/lib/quote-status'
import { adminErrorText } from '@/lib/admin-error'

const statuses = QUOTE_STATUSES

/** finished : voyage confirmé dont le retour est passé → badge « Terminé » (statut calculé, non modifiable ici). */
export function StatusSelect({ quoteId, currentStatus, finished = false }: { quoteId: string, currentStatus: QuoteStatus, finished?: boolean }) {
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<QuoteStatus>(currentStatus)
  const [error, setError] = useState('')
  // La liste se met à jour toute seule : le statut changé ailleurs (autre personne, règle automatique) doit suivre
  useEffect(() => setStatus(currentStatus), [currentStatus])

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value as QuoteStatus
    const previousStatus = status
    setStatus(newStatus)
    setError('')
    
    startTransition(async () => {
      try {
        const result = await updateQuoteStatus(quoteId, newStatus)
        // Changement refusé (date de départ dépassée) : on revient au statut réel ; e-mail non parti : on le signale
        if (!result.success) setStatus(previousStatus)
        if (result.emailError) setError(result.emailError)
      } catch (err) {
        setStatus(previousStatus)
        setError(adminErrorText(err, 'Impossible de modifier le statut.'))
      }
    })
  }

  const currentColor = statuses.find(s => s.value === status)?.color || 'bg-gray-100'

  if (finished && status === 'CONFIRME') {
    return (
      <span title="Voyage terminé : statut automatique le lendemain du retour" className="inline-flex rounded-full bg-slate-700 px-2.5 py-0.5 text-xs font-semibold text-white">Terminé</span>
    )
  }

  return (
    <div className="relative flex flex-col items-start gap-1">
      <select
        value={status}
        onChange={handleChange}
        disabled={isPending}
        aria-label={`Statut de la demande ${quoteId}`}
        aria-busy={isPending}
        className={`appearance-none rounded-full px-2.5 py-0.5 text-xs font-semibold cursor-pointer outline-none border-none ${currentColor} ${isPending ? 'opacity-50' : ''}`}
      >
        {statuses.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      {isPending && <Loader2 className="absolute -right-5 top-1 h-3 w-3 animate-spin text-gray-500" aria-label="Mise à jour en cours" />}
      {error && (
        <span role="alert" className="flex items-center gap-1 text-xs text-red-700">
          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
          {error}
        </span>
      )}
    </div>
  )
}
