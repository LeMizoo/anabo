'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Upload } from 'lucide-react'
import { ACCEPTED_DOCUMENT_TYPES, CLIENT_DOCUMENT_KINDS, DOCUMENT_KIND_LABELS, MAX_DOCUMENT_SIZE } from '@/lib/document-kinds'

const COPY = {
  fr: { title: 'Envoyer un document', help: 'Preuve de paiement, passeport, billet d’avion… PDF ou photo, 8 Mo maximum.', file: 'Fichier', kind: 'Type de document', note: 'Message (facultatif)', send: 'Envoyer', sending: 'Envoi…', ok: 'Merci, votre document a bien été envoyé. Nous le vérifions rapidement.', tooBig: 'Fichier trop lourd (8 Mo maximum).', format: 'Format non accepté : PDF, JPG, PNG, WEBP ou HEIC uniquement.', limit: 'Nombre maximal d’envois atteint pour le moment. Écrivez-nous sur WhatsApp.', invalid: 'Lien invalide.', error: 'Envoi impossible. Réessayez ou écrivez-nous sur WhatsApp.' },
  en: { title: 'Send a document', help: 'Proof of payment, passport, flight ticket… PDF or photo, 8 MB maximum.', file: 'File', kind: 'Document type', note: 'Message (optional)', send: 'Send', sending: 'Sending…', ok: 'Thank you, your document has been sent. We will check it shortly.', tooBig: 'File too large (8 MB maximum).', format: 'Format not accepted: PDF, JPG, PNG, WEBP or HEIC only.', limit: 'Upload limit reached for now. Please write to us on WhatsApp.', invalid: 'Invalid link.', error: 'Upload failed. Try again or write to us on WhatsApp.' },
  it: { title: 'Inviateci un documento', help: 'Prova di pagamento, passaporto, biglietto aereo… PDF o foto, 8 MB al massimo.', file: 'File', kind: 'Tipo di documento', note: 'Messaggio (facoltativo)', send: 'Inviate', sending: 'Invio…', ok: 'Grazie, il vostro documento è stato inviato. Lo controlliamo al più presto.', tooBig: 'File troppo pesante (8 MB al massimo).', format: 'Formato non accettato: solo PDF, JPG, PNG, WEBP o HEIC.', limit: 'Limite di invii raggiunto per ora. Scriveteci su WhatsApp.', invalid: 'Link non valido.', error: 'Invio non riuscito. Riprovate o scriveteci su WhatsApp.' },
}

/** Dépôt d'un document par le client depuis son lien de suivi signé. */
export function ClientDocumentUpload({ reference, token, locale }: { reference: string; token: string; locale: 'fr' | 'en' | 'it' }) {
  const t = COPY[locale]
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const input = 'mt-1 w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const file = form.get('file')
    if (file instanceof File && file.size > MAX_DOCUMENT_SIZE) {
      setMessage({ ok: false, text: t.tooBig })
      return
    }
    form.set('ref', reference)
    form.set('token', token)
    setPending(true)
    setMessage(null)
    try {
      // Lien aussi dans l'adresse : le serveur vérifie le lien et les quotas avant de recevoir le fichier
      const res = await fetch(`/api/devis-documents?ref=${encodeURIComponent(reference)}&token=${encodeURIComponent(token)}`, { method: 'POST', body: form })
      if (!res.ok) {
        const text = res.status === 413 ? t.tooBig : res.status === 415 ? t.format : res.status === 429 ? t.limit : res.status === 403 ? t.invalid : t.error
        setMessage({ ok: false, text })
        return
      }
      formRef.current?.reset()
      setMessage({ ok: true, text: t.ok })
      router.refresh()
    } catch {
      setMessage({ ok: false, text: t.error })
    } finally {
      setPending(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="mt-5 space-y-3 border-t border-ink/10 pt-4">
      <p className="font-semibold">{t.title}</p>
      <p className="text-xs text-ink/70">{t.help}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          {t.kind}
          <select name="kind" defaultValue="PREUVE_PAIEMENT" className={input}>
            {CLIENT_DOCUMENT_KINDS.map((k) => <option key={k} value={k}>{DOCUMENT_KIND_LABELS[k][locale]}</option>)}
          </select>
        </label>
        <label className="block text-sm">
          {t.file}
          <input type="file" name="file" required accept={ACCEPTED_DOCUMENT_TYPES} className={`${input} file:mr-3 file:rounded-md file:border-0 file:bg-ink/5 file:px-3 file:py-1 file:text-sm`} />
        </label>
      </div>
      <label className="block text-sm">
        {t.note}
        <input name="note" maxLength={500} className={input} />
      </label>
      {message && <p role={message.ok ? 'status' : 'alert'} className={`rounded-lg p-2 text-sm ${message.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>{message.text}</p>}
      <button type="submit" disabled={pending} className="btn-accent disabled:opacity-60">
        <Upload className="h-4 w-4" aria-hidden="true" />
        {pending ? t.sending : t.send}
      </button>
    </form>
  )
}
