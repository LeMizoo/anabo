import Link from 'next/link'
import { Car, UserPlus } from 'lucide-react'

/**
 * Petite icône à côté d'un « non affecté » / « non précisé » : un clic mène directement
 * au formulaire d'affectation (chauffeur) ou à la fiche du chauffeur (véhicule).
 */
export function AssignShortcut({ href, kind, label }: { href: string; kind: 'driver' | 'vehicle'; label?: string }) {
  const Icon = kind === 'driver' ? UserPlus : Car
  const text = label || (kind === 'driver' ? 'Affecter un chauffeur' : 'Assigner un véhicule')
  return (
    <Link
      href={href}
      title={text}
      aria-label={text}
      className="ml-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 align-middle text-orange-700 ring-1 ring-orange-200 transition hover:bg-orange-600 hover:text-white print:hidden"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  )
}
