import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ChevronLeft, Mail, MessageCircle, Phone } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { quotesForClient } from '@/lib/crm-clients'
import { INTERACTION_CHANNEL_LABELS, INTERACTION_DIRECTION_LABELS, isInteractionChannel, isInteractionDirection } from '@/lib/crm'
import { CONTACT_SOURCE_LABELS, SERVICE_TYPE_LABELS, effectiveContactSource, effectiveServiceType } from '@/lib/commercial'
import { whatsappDigits } from '@/lib/quote-status'
import { displayStatus } from '@/lib/trip-status'
import { formatAmount } from '@/lib/payment-settings'
import { formatTimestamp, formatTripDate } from '@/lib/datetime'
import { loadEmailHistory } from '@/lib/email-history'
import { EmailHistory } from '@/components/admin/EmailHistory'
import { getAdminLang } from '@/lib/admin-lang'
import { tr } from '@/lib/admin-lang-shared'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ key: string }> }

/** Fiche client : coordonnées, toutes ses demandes et le journal des échanges. */
export default async function ClientDetailPage({ params }: Props) {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const key = decodeURIComponent((await params).key)
  const quotes = await quotesForClient(key)
  if (quotes.length === 0) notFound()

  const latest = quotes[0]
  const phone = quotes.find((q) => q.phone)?.phone || ''
  const email = quotes.find((q) => q.email)?.email || ''
  const references = new Map(quotes.map((q) => [q.id, q.reference]))
  const interactions = await prisma.quoteInteraction
    .findMany({ where: { quoteId: { in: quotes.map((q) => q.id) } }, orderBy: { occurredAt: 'desc' }, take: 200 })
    .catch(() => null) // table absente tant que la migration 0020 n'est pas passée
  const lang = await getAdminLang()
  const emails = await loadEmailHistory({ emails: quotes.map((q) => q.email), references: quotes.map((q) => q.reference) })
  const quoteLinks = new Map(quotes.map((q) => [q.reference, q.id]))

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/clients" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Clients
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{`${latest.firstName} ${latest.lastName}`.trim()}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {quotes.length} demande{quotes.length > 1 ? 's' : ''} · client depuis le {formatTripDate(quotes[quotes.length - 1].createdAt)}
          {latest.country ? ` · ${latest.country}` : ''}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {phone && (
            <>
              <a href={`https://wa.me/${whatsappDigits(phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
              </a>
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
                <Phone className="h-4 w-4" aria-hidden="true" /> {phone}
              </a>
            </>
          )}
          {email && (
            <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
              <Mail className="h-4 w-4" aria-hidden="true" /> {email}
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm" aria-labelledby="client-quotes">
          <h2 id="client-quotes" className="mb-4 text-lg font-semibold">Demandes</h2>
          <ul className="divide-y divide-gray-100 text-sm">
            {quotes.map((q) => (
              <li key={q.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.reference}</Link>
                  <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${displayStatus(q).color}`}>{displayStatus(q).label}</span>
                  {q.archivedAt && <span className="ml-2 text-xs text-gray-500">archivée</span>}
                  <p className="mt-1 text-gray-700">{q.circuitTitle || SERVICE_TYPE_LABELS[effectiveServiceType(q)].fr}</p>
                  <p className="text-xs text-gray-500">
                    {q.startDate ? `Départ ${formatTripDate(q.startDate)}` : 'Dates à définir'} · {CONTACT_SOURCE_LABELS[effectiveContactSource(q)]} · reçue le {formatTripDate(q.createdAt)}
                  </p>
                </div>
                <p className="shrink-0 font-semibold text-gray-900">{typeof q.quoteTotalAmount === 'number' ? formatAmount(q.quoteTotalAmount, q.quoteCurrency) : '—'}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm" aria-labelledby="client-journal">
          <h2 id="client-journal" className="mb-4 text-lg font-semibold">Journal des échanges</h2>
          {interactions === null ? (
            <p className="text-sm text-amber-800">Journal indisponible : exécutez le script 0020_quote_interactions_negotiation_phpmyadmin.sql.</p>
          ) : interactions.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun échange noté. Ajoutez-en depuis la page d’une demande.</p>
          ) : (
            <ol className="space-y-4 text-sm">
              {interactions.map((i) => (
                <li key={i.id} className="border-l-2 border-accent/40 pl-3">
                  <p className="text-xs text-gray-500">
                    {formatTimestamp(i.occurredAt)} · {isInteractionChannel(i.channel) ? INTERACTION_CHANNEL_LABELS[i.channel] : i.channel}
                    {isInteractionDirection(i.direction) ? ` · ${INTERACTION_DIRECTION_LABELS[i.direction].toLowerCase()}` : ''} ·{' '}
                    <Link href={`/admin/demandes/${i.quoteId}`} className="text-blue-700 hover:underline">{references.get(i.quoteId)}</Link>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-gray-800">{i.summary}</p>
                  <p className="text-xs text-gray-500">{i.author}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section id="emails" className="scroll-mt-24 rounded-xl border border-gray-200 bg-white p-6 shadow-sm" aria-labelledby="client-emails">
        <h2 id="client-emails" className="text-lg font-semibold">{tr(lang, 'E-mails envoyés au client', 'Emails sent to the client')}{emails?.length ? <span className="ml-2 text-sm font-normal text-gray-500">({emails.length})</span> : null}</h2>
        <p className="mb-4 mt-1 text-xs text-gray-500">{tr(lang, 'Contenu exact de chaque e-mail parti de la plateforme (devis, paiements, relances…). Cliquez sur un e-mail pour le lire. Ses réponses arrivent dans la boîte de réception habituelle : notez-les au journal.', 'Exact content of every email sent by the platform (quotes, payments, follow-ups…). Click an email to read it. Their replies arrive in the usual inbox: note them in the log.')}</p>
        <EmailHistory items={emails} lang={lang} quoteLinks={quoteLinks} />
      </section>
    </div>
  )
}
