'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateQuoteStatus } from '@/app/admin/actions'
import { QuoteStatus } from '@/generated/prisma/enums'
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react'
import { adminErrorText } from '@/lib/admin-error'

export function StatusUpdateForm({ 
  quoteId, 
  currentStatus, 
  finished = false,
}: { 
  quoteId: string, 
  currentStatus: QuoteStatus, 
  /** Voyage confirmé dont le retour est passé : « Terminé » */
  finished?: boolean,
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  
  const [status, setStatus] = useState<QuoteStatus>(currentStatus)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')

    startTransition(async () => {
      try {
        const result = await updateQuoteStatus(quoteId, status, undefined)

        if (result.emailError) {
          setErrorMsg(result.emailError)
          router.refresh()
        } else {
          if (result.emailSent) {
            setSuccessMsg('Statut mis à jour et e-mail envoyé au client ! Redirection...')
          } else if (result.statusChanged) {
            setSuccessMsg('Statut mis à jour avec succès ! Redirection...')
          } else {
            setSuccessMsg('Aucune modification nécessaire (statut identique). Redirection...')
          }

          setTimeout(() => {
            router.push('/admin/dashboard')
            router.refresh()
          }, 1500)
        }
      } catch (error) {
        setErrorMsg(adminErrorText(error, 'Impossible de mettre à jour le statut.'))
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {successMsg && (
        <div className="bg-green-50 text-green-700 p-3 rounded-lg flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5" /> {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg flex items-center gap-2 text-sm font-medium">
          <AlertCircle className="w-5 h-5" /> {errorMsg}
        </div>
      )}

      {finished && currentStatus === 'CONFIRME' && (
        <div className="rounded-lg bg-slate-100 p-3 text-sm text-slate-800">
          <span className="mr-2 inline-flex rounded-full bg-slate-700 px-2.5 py-0.5 text-xs font-semibold text-white">Terminé</span>
          Le voyage est terminé : ce statut s’applique tout seul le lendemain du retour, et une lettre de remerciement part automatiquement au client (voir le journal des échanges). Ne changez le statut ci-dessous que pour corriger une erreur.
        </div>
      )}

      <div className="max-w-xs">
        <label htmlFor={`quote-status-${quoteId}`} className="block text-sm font-medium text-gray-700 mb-1">{finished && currentStatus === 'CONFIRME' ? 'Corriger le statut' : 'Nouveau statut'}</label>
        <select 
          id={`quote-status-${quoteId}`}
          value={status} 
          onChange={(e) => setStatus(e.target.value as QuoteStatus)} 
          disabled={isPending}
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-gray-800 focus:ring-1 focus:ring-gray-800"
        >
          <option value="NOUVEAU">Nouveau</option>
          <option value="CONTACTE">Contacté</option>
          <option value="DEVIS_ENVOYE">Devis envoyé</option>
          <option value="CONFIRME">Confirmé</option>
          <option value="PERDU">Perdu</option>
        </select>
      </div>
      
      <div className="flex justify-end pt-2">
        <button 
          type="submit" 
          disabled={isPending}
          aria-busy={isPending}
          className="rounded-lg bg-gray-900 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-50 flex items-center gap-2"
        >
          {isPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
          Mettre à jour le statut et notifier
        </button>
      </div>
    </form>
  )
}
