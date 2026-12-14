import { Check, X } from 'lucide-react'

const STEPS = [
  { key: 'NOUVEAU', label: 'Nouveau' },
  { key: 'CONTACTE', label: 'Contacté' },
  { key: 'DEVIS_ENVOYE', label: 'Devis envoyé' },
  { key: 'CONFIRME', label: 'Confirmé' },
  { key: 'TERMINE', label: 'Terminé' },
] as const

/**
 * Frise de progression d'une demande : Nouveau → Contacté → Devis envoyé → Confirmé → Terminé.
 * Étapes franchies en vert, étape en cours en couleur ; « Perdu » arrête la frise en rouge.
 */
export function StatusTimeline({ status, finished }: { status: string; finished: boolean }) {
  const lost = status === 'PERDU'
  const current = finished ? 4 : Math.max(0, STEPS.findIndex((s) => s.key === status))
  return (
    <ol aria-label="Progression de la demande" className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1.5 text-[11px] font-medium print:hidden">
      {STEPS.map((step, i) => {
        const done = !lost && i < current
        const active = !lost && i === current
        return (
          <li key={step.key} className="flex shrink-0 items-center gap-1" aria-current={active ? 'step' : undefined}>
            {i > 0 && <span aria-hidden="true" className={`h-0.5 w-4 rounded sm:w-8 ${done || active ? 'bg-green-500' : 'bg-gray-200'}`} />}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                active ? 'bg-ink text-white' : done ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-400'
              }`}
            >
              {done && <Check className="h-3 w-3" aria-hidden="true" />}
              {step.label}
            </span>
          </li>
        )
      })}
      {lost && (
        <li className="flex shrink-0 items-center gap-1" aria-current="step">
          <span aria-hidden="true" className="h-0.5 w-4 rounded bg-red-300 sm:w-8" />
          <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-white">
            <X className="h-3 w-3" aria-hidden="true" />
            Perdu
          </span>
        </li>
      )}
    </ol>
  )
}
