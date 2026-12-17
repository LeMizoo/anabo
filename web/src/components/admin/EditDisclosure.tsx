import { Pencil, Plus, X } from 'lucide-react'

/**
 * Formulaire ouvert seulement à la demande : un bouton « Modifier » (ou « Ajouter ») déplie le formulaire.
 * `open` force l'ouverture (ex. information encore jamais saisie).
 */
export function EditDisclosure({ label = 'Modifier', kind = 'edit', open = false, children }: { label?: string; kind?: 'edit' | 'add'; open?: boolean; children: React.ReactNode }) {
  const Icon = kind === 'add' ? Plus : Pencil
  return (
    <details className="group mt-3 print:hidden" open={open}>
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:border-ink/40 hover:text-ink [&::-webkit-details-marker]:hidden">
        <Icon className="h-3.5 w-3.5 group-open:hidden" aria-hidden="true" />
        <span className="group-open:hidden">{label}</span>
        <X className="hidden h-3.5 w-3.5 group-open:inline" aria-hidden="true" />
        <span className="hidden group-open:inline">Fermer</span>
      </summary>
      <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50/60 p-4">{children}</div>
    </details>
  )
}
