import { ChevronDown } from 'lucide-react'

/**
 * Bloc « avancé » d'une page de l'Admin : affiché normalement en mode avancé,
 * replié sous son titre en mode simple (un clic l'ouvre ; aucune fonction n'est retirée).
 */
export function AdvancedBlock({ simple, title, children, show = true }: { simple: boolean; title: string; children: React.ReactNode; show?: boolean }) {
  // Rien à afficher (bloc sans contenu pour cette demande ou ce rôle) : pas de barre vide
  if (!show) return null
  if (!simple) return <>{children}</>
  return (
    <details className="group rounded-xl border border-dashed border-gray-300 bg-white/70 print:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 text-sm [&::-webkit-details-marker]:hidden">
        <span className="font-semibold text-gray-700">{title}</span>
        <span className="inline-flex items-center gap-1 text-xs text-gray-500">
          <span className="group-open:hidden">Plus d’options</span>
          <span className="hidden group-open:inline">Masquer</span>
          <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>
      <div className="space-y-4 p-2 pt-0">{children}</div>
    </details>
  )
}
