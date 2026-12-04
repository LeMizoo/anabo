'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Upload } from 'lucide-react'
import { ACCEPTED_DOCUMENT_TYPES, DOCUMENT_KINDS, DOCUMENT_KIND_LABELS, MAX_DOCUMENT_SIZE } from '@/lib/document-kinds'

/** Ajout d'un document par l'équipe (envoi direct, 8 Mo maximum). */
export function AdminDocumentUpload({ quoteId }: { quoteId: string }) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get('file')
    if (file instanceof File && file.size > MAX_DOCUMENT_SIZE) {
      setMessage({ ok: false, text: 'Fichier trop lourd (8 Mo maximum).' })
      return
    }
    setPending(true)
    setMessage(null)
    try {
      const res = await fetch(`/admin/demandes/${quoteId}/documents`, { method: 'POST', body: form })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Envoi impossible.')
      formRef.current?.reset()
      setMessage({ ok: true, text: 'Document ajouté.' })
      router.refresh()
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'Envoi impossible.' })
    } finally {
      setPending(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium text-gray-700">
          Fichier (PDF, JPG, PNG, WEBP, HEIC · 8 Mo max.) *
          <input type="file" name="file" required accept={ACCEPTED_DOCUMENT_TYPES} className={`${input} file:mr-3 file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1 file:text-sm`} />
        </label>
        <label className="block text-sm font-medium text-gray-700">
          Nature
          <select name="kind" defaultValue="FACTURE" className={input}>
            {DOCUMENT_KINDS.map((k) => <option key={k} value={k}>{DOCUMENT_KIND_LABELS[k].fr}</option>)}
          </select>
        </label>
      </div>
      <label className="block text-sm font-medium text-gray-700">
        Note (facultatif)
        <input name="note" maxLength={500} className={input} />
      </label>
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input type="checkbox" name="shared" className="accent-accent" />
        Visible par le client sur sa page de suivi
      </label>
      {message && <p role={message.ok ? 'status' : 'alert'} className={`rounded-lg p-2 text-sm ${message.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{message.text}</p>}
      <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
        <Upload className="h-4 w-4" aria-hidden="true" />
        {pending ? 'Envoi…' : 'Ajouter le document'}
      </button>
    </form>
  )
}
