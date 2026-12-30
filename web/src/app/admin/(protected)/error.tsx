'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { adminErrorMessage } from '@/lib/admin-error'

/** Erreur dans une page de l'Admin : message clair, « Réessayer » et retour au tableau de bord. */
export default function AdminErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Saisie refusée (montant, date…) : dire laquelle, et que rien n'a été enregistré
  const message = adminErrorMessage(error)
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
      <AlertTriangle aria-hidden="true" className="mx-auto h-10 w-10 text-amber-600" />
      <h1 className="mt-4 text-xl font-bold text-gray-900">{message ? 'Non enregistré' : 'Cette page n’a pas pu s’afficher'}</h1>
      <p className="mt-2 text-sm text-gray-600">
        {message ?? 'Ce qui était déjà enregistré est conservé. Réessayez dans un instant ; si le problème continue, notez la référence ci-dessous.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
          <RefreshCw aria-hidden="true" className="h-4 w-4" /> {message ? 'Revenir à la page' : 'Réessayer'}
        </button>
        <Link href="/admin/dashboard" className="inline-flex items-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
          Tableau de bord
        </Link>
      </div>
      {error.digest && !message && <p className="mt-5 text-xs text-gray-500">Réf. {error.digest}</p>}
    </div>
  )
}
