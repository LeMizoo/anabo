import Link from 'next/link'
import { Paperclip } from 'lucide-react'
import { emailKindLabel, emailPreviewDocument, type EmailHistoryItem } from '@/lib/email-history'
import { formatTimestamp } from '@/lib/datetime'
import { tr, type AdminLang } from '@/lib/admin-lang-shared'

/**
 * E-mails envoyés au client par la plateforme, avec leur contenu exact (un clic pour lire).
 * Le contenu s'affiche dans un cadre isolé (aucun script) ; les liens s'ouvrent dans un nouvel onglet.
 */
export function EmailHistory({ items, lang, quoteLinks }: { items: EmailHistoryItem[] | null; lang: AdminLang; quoteLinks?: Map<string, string> }) {
  if (items === null) {
    return <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{tr(lang, 'Copie des e-mails indisponible : exécutez le script 0029_email_messages_phpmyadmin.sql. Les e-mails partent normalement.', 'Email copies unavailable: run the 0029_email_messages_phpmyadmin.sql script. Emails are still sent normally.')}</p>
  }
  if (items.length === 0) {
    return <p className="text-sm text-gray-500">{tr(lang, 'Aucun e-mail enregistré pour l’instant (copie conservée depuis le 18/12/2026).', 'No email recorded yet (copies kept since 18/12/2026).')}</p>
  }
  return (
    <ol className="space-y-2 text-sm">
      {items.map((m) => {
        const quoteId = m.reference ? quoteLinks?.get(m.reference) : undefined
        return (
          <li key={m.id}>
            <details className="group rounded-lg border border-gray-200 bg-white open:border-blue-200 open:shadow-sm">
              <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-2 gap-y-1 px-3 py-2">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${m.status === 'ECHEC' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                  {m.status === 'ECHEC' ? tr(lang, 'non parti', 'not sent') : tr(lang, 'envoyé', 'sent')}
                </span>
                <span className="font-medium text-gray-900">{m.subject}</span>
                <span className="ml-auto text-xs text-gray-500">{formatTimestamp(m.sentAt, lang)}</span>
                <span className="basis-full text-xs text-gray-500">
                  {emailKindLabel(m.kind, lang)} · {tr(lang, 'à', 'to')} {m.toEmail}
                  {m.reference ? <> · {quoteId ? <Link href={`/admin/demandes/${quoteId}`} className="text-blue-700 hover:underline">{m.reference}</Link> : m.reference}</> : null}
                  {m.attachments ? <> · <Paperclip className="inline h-3 w-3" aria-hidden="true" /> {m.attachments}</> : null}
                </span>
              </summary>
              <div className="border-t border-gray-100 p-2">
                {m.error && <p className="mb-2 rounded bg-red-50 p-2 text-xs text-red-800">{tr(lang, 'Erreur :', 'Error:')} {m.error}</p>}
                <iframe
                  title={m.subject}
                  srcDoc={emailPreviewDocument(m.html)}
                  sandbox="allow-popups allow-popups-to-escape-sandbox"
                  loading="lazy"
                  className="h-[28rem] w-full rounded border border-gray-100 bg-white"
                />
              </div>
            </details>
          </li>
        )
      })}
    </ol>
  )
}
