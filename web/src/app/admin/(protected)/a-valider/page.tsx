import { STALE_FOLLOW_UP_DAYS, STALE_LOST_DAYS, expireOutdatedQuotes, findStaleIncompleteQuotes } from '@/lib/quote-expiry'
import { noteFollowUpAction } from '@/lib/follow-up-actions'
import { buildFollowUpMessage, missingFollowUpInfo } from '@/lib/follow-up-message'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { calculateQuoteAmount } from '@/lib/quote-amount'
import { validateCalculatedAmountAction } from '@/lib/quote-amount-actions'
import { sendQuoteAction } from '@/lib/quote-prep-actions'
import { archiveQuotes } from '@/app/admin/actions'
import { isReadyToArchive, isTripFinished } from '@/lib/trip-status'
import { formatAmount } from '@/lib/payment-settings'
import { formatMgDate, formatTripDate } from '@/lib/datetime'
import { quoteStatusColor, quoteStatusLabel } from '@/lib/quote-status'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { emailIssues, openEmailIssues } from '@/lib/email-check'
import { formatMgDateTime } from '@/lib/datetime'
import { LANGUAGE_LABEL, getTranslationTodos } from '@/lib/translation-status'
import { dismissTranslationAction } from '@/lib/translation-actions'

export const dynamic = 'force-dynamic'

const RETURN = '/admin/a-valider'
const btn = 'rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60'
const btnSend = 'rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60'

/**
 * « À valider » : la plateforme prépare (montant calculé, brouillon du devis, voyages terminés, documents, acomptes),
 * l'équipe valide en un clic. Aucun e-mail ne part au client sans le bouton « Valider et envoyer ».
 */
export default async function AValiderPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const { ok, erreur } = await searchParams
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  await expireOutdatedQuotes()
  const [toPrepare, confirmed, docs, stale, bounced, translations] = await Promise.all([
    prisma.quoteRequest.findMany({ where: { ...NOT_ARCHIVED, status: { in: ['NOUVEAU', 'CONTACTE'] } }, orderBy: { createdAt: 'asc' }, take: 30 }),
    prisma.quoteRequest.findMany({ where: { ...NOT_ARCHIVED, status: 'CONFIRME' }, orderBy: { startDate: 'asc' } }),
    prisma.quoteDocument
      .findMany({ where: { source: 'CLIENT', seenAt: null, deletedAt: null }, select: { quoteId: true }, distinct: ['quoteId'] })
      .catch(() => [] as { quoteId: string }[]),
    findStaleIncompleteQuotes().catch(() => []),
    openEmailIssues().catch(() => []),
    getTranslationTodos(),
  ])
  const badStale = await emailIssues(stale.map((q) => q.id))
  // Les demandes à relancer ont leur propre liste : elles ne sont pas répétées dans « Devis à préparer ».
  const staleIds = new Set(stale.map((q) => q.id))

  const prepared = await Promise.all(
    toPrepare.filter((q) => !staleIds.has(q.id)).map(async (q) => ({ q, calc: await calculateQuoteAmount(q).catch(() => null) })),
  )
  const toArchive = confirmed.filter((q) => isReadyToArchive(q))
  const depositsPending = confirmed.filter((q) => !q.depositPaidAt && !isTripFinished(q))
  const docQuotes = docs.length
    ? await prisma.quoteRequest.findMany({ where: { id: { in: docs.map((d) => d.quoteId) } }, select: { id: true, reference: true, firstName: true, lastName: true } })
    : []

  const total = prepared.length + stale.length + bounced.length + toArchive.length + depositsPending.length + docQuotes.length + translations.length
  const card = 'rounded-xl border border-gray-200 bg-white shadow-sm'

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
          <CheckCircle2 className="h-6 w-6 text-accent" aria-hidden="true" /> À valider
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          La plateforme prépare, vous validez. Aucun e-mail ne part au client sans le bouton « Valider et envoyer ». {total === 0 && 'Rien à valider pour le moment.'}
        </p>
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <strong>Règle des dates dépassées :</strong> une demande Nouveau, Contacté ou Devis envoyé dont la date de départ est passée sans confirmation est classée « Perdu » automatiquement le lendemain du départ (aucun message au client, note dans l’historique). Pour la relancer : changez d’abord les dates, puis le statut.
          <br />
          <strong>Règle sans nouvelles :</strong> une demande sans date de départ ni montant est « à relancer » après {STALE_FOLLOW_UP_DAYS} jours sans échange : un e-mail de relance part alors automatiquement, une seule fois, avec ce qui manque, dans la langue du client. Sans réponse, elle est classée « Perdu » automatiquement après {STALE_LOST_DAYS} jours (note dans l’historique). Noter une relance repart pour {STALE_LOST_DAYS} jours.
          <br />
          <strong>Voyage terminé :</strong> le lendemain du retour, le statut passe à « Terminé » et une lettre de remerciement part automatiquement au client, une seule fois, dans sa langue (notée au journal).
        </p>
      </div>

      {ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">{ok}</p>}
      {erreur && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{erreur}</p>}

      {bounced.length > 0 && (
        <section id="av-emails" className={`${card} scroll-mt-20 border-red-200`} aria-labelledby="av-emails-titre">
          <h2 id="av-emails-titre" className="border-b border-red-100 bg-red-50/60 px-5 py-3 text-lg font-semibold">E-mails refusés : adresse à corriger ({bounced.length})</h2>
          <p className="px-5 pt-3 text-xs text-gray-600">Ces clients ne reçoivent pas nos e-mails (adresse inexistante, boîte pleine ou e-mail signalé comme spam). Les e-mails automatiques sont arrêtés : demandez la bonne adresse par WhatsApp, puis corrigez-la dans la fiche.</p>
          <ul className="divide-y divide-gray-100">
            {bounced.map((q) => {
              const digits = q.phone.replace(/\D/g, '')
              return (
                <li key={q.id} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <Link href={`/admin/demandes/${q.id}#courriel`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link>
                    <span className="ml-2 text-xs text-gray-500">{q.reference}</span>
                    <p className="break-all text-gray-700">{q.email}</p>
                    <p className="text-xs text-red-800">{q.issue.summary}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {digits && (
                      <a href={`https://wa.me/${digits}?text=${encodeURIComponent(`Bonjour ${q.firstName}, je n'arrive pas à vous joindre par e-mail à l'adresse ${q.email} concernant votre demande ${q.reference}. Pouvez-vous me confirmer votre adresse e-mail ?`)}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">WhatsApp</a>
                    )}
                    <Link href={`/admin/demandes/${q.id}#courriel`} className={btn}>Corriger l’adresse</Link>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {stale.length > 0 && (
        <section id="av-relances" className={`${card} scroll-mt-20 border-amber-200`} aria-labelledby="av-relances-titre">
          <h2 id="av-relances-titre" className="border-b border-amber-100 bg-amber-50/60 px-5 py-3 text-lg font-semibold">À relancer : sans date ni montant ({stale.length})</h2>
          <ul className="divide-y divide-gray-100">
            {stale.map((q) => {
              const digits = q.phone.replace(/\D/g, '')
              return (
                <li key={q.id} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link>
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${quoteStatusColor(q.status)}`}>{quoteStatusLabel(q.status)}</span>
                    <p className="text-gray-700">{q.circuitTitle || 'Circuit à définir'} · sans nouvelles depuis {q.idleDays} jours</p>
                    <p className="text-xs text-gray-600">Manque : {missingFollowUpInfo(q).join(', ') || 'précisions du client'}</p>
                    <p className="text-xs text-gray-600">{badStale.has(q.id) ? <strong className="text-red-700">E-mail refusé par la messagerie du client : relancez par WhatsApp ou téléphone et corrigez l’adresse dans la fiche.</strong> : q.autoFollowUpAt ? `E-mail de relance envoyé automatiquement le ${formatMgDate(q.autoFollowUpAt)}.` : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q.email) ? 'E-mail de relance automatique en cours d’envoi.' : 'Pas d’e-mail valide : relancez par WhatsApp ou téléphone.'}</p>
                    <p className="text-xs text-amber-800">Classée « Perdu » automatiquement le {formatMgDate(q.lostOn)} sans nouvel échange.</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {digits && (
                      <a href={`https://wa.me/${digits}?text=${encodeURIComponent(buildFollowUpMessage(q).text)}`} title="Ouvre WhatsApp avec le message de relance déjà rédigé" target="_blank" rel="noopener noreferrer" className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">WhatsApp</a>
                    )}
                    <a href={`mailto:${q.email}`} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">E-mail</a>
                    <form action={noteFollowUpAction} className="flex items-center gap-1">
                      <input type="hidden" name="quoteId" value={q.id} />
                      <select name="channel" aria-label="Canal de la relance" defaultValue="WHATSAPP" className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs">
                        <option value="WHATSAPP">WhatsApp</option>
                        <option value="EMAIL">E-mail</option>
                        <option value="TELEPHONE">Téléphone</option>
                      </select>
                      <FormSubmitButton label="J’ai relancé" pendingLabel="…" className={btn} />
                    </form>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {translations.length > 0 && (
        <section id="av-traductions" className={`${card} scroll-mt-20 border-sky-200`} aria-labelledby="av-traductions-titre">
          <h2 id="av-traductions-titre" className="border-b border-sky-100 bg-sky-50/60 px-5 py-3 text-lg font-semibold">Traductions à faire dans Sanity ({translations.length})</h2>
          <p className="px-5 pt-3 text-xs text-gray-600">Ces pages ont été modifiées dans une langue, mais pas encore dans les autres. Ouvrez chaque version dans Studio, faites la même modification, puis Publish : la ligne disparaît d’elle-même. Si la modification ne concernait qu’une langue (faute de frappe, par exemple), cliquez sur « Rien à traduire ».</p>
          <ul className="divide-y divide-gray-100">
            {translations.map((t) => (
              <li key={t.group} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{t.title}{t.kind === 'legal' && <span className="ml-2 text-xs font-normal text-gray-500">page juridique</span>}</p>
                  <p className="text-gray-700">Modifiée : {t.updated.map((v) => `${LANGUAGE_LABEL[v.language] || v.language} (${formatMgDateTime(v.updatedAt)})`).join(', ')}</p>
                  <p className="text-xs text-sky-900">À mettre à jour : {t.behind.map((v) => LANGUAGE_LABEL[v.language] || v.language).join(', ')}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {t.behind.map((v) => (
                    <a key={v.id} href={v.studioUrl} target="_blank" rel="noopener noreferrer" className={btn}>{`Ouvrir ${LANGUAGE_LABEL[v.language] || v.language} dans Studio`}</a>
                  ))}
                  <form action={dismissTranslationAction}>
                    <input type="hidden" name="group" value={t.group} />
                    <input type="hidden" name="at" value={t.latestAt} />
                    <FormSubmitButton label="Rien à traduire" pendingLabel="…" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60" />
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card} aria-labelledby="av-devis">
        <h2 id="av-devis" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Devis à préparer ({prepared.length})</h2>
        {prepared.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">Aucune demande en attente de devis.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {prepared.map(({ q, calc }) => {
              const hasText = !!q.quoteDetails?.trim()
              const hasAmount = q.quoteTotalAmount !== null
              return (
                <li key={q.id} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link>
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${quoteStatusColor(q.status)}`}>{quoteStatusLabel(q.status)}</span>
                    <p className="text-gray-700">{q.circuitTitle || 'Circuit à définir'} · {q.startDate ? formatTripDate(q.startDate) : 'dates à définir'}</p>
                    <p className="text-xs text-gray-500">
                      Montant : {hasAmount ? <strong>{formatAmount(q.quoteTotalAmount ?? 0, q.quoteCurrency)}</strong> : calc ? <>calculé <strong>{formatAmount(calc.total, calc.currency)}</strong> (à valider)</> : <span className="text-amber-800">à saisir (véhicule ou durée manquants)</span>}
                      {' · '}Texte : {hasText ? 'modifié par l’équipe' : 'automatique'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {!hasAmount && calc && (
                      <form action={validateCalculatedAmountAction}>
                        <input type="hidden" name="quoteId" value={q.id} />
                        <input type="hidden" name="returnTo" value={RETURN} />
                        <FormSubmitButton label="Valider le montant" pendingLabel="…" className={btn} />
                      </form>
                    )}
                    {hasAmount && (
                      <form action={sendQuoteAction}>
                        <input type="hidden" name="quoteId" value={q.id} />
                        <input type="hidden" name="returnTo" value={RETURN} />
                        <FormSubmitButton label="Valider et envoyer" pendingLabel="Envoi…" className={btnSend} />
                      </form>
                    )}
                    <Link href={`/admin/demandes/${q.id}#rubrique-voyage`} className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">Modifier</Link>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="av-acomptes">
        <h2 id="av-acomptes" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Acomptes attendus ({depositsPending.length})</h2>
        {depositsPending.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">Aucun acompte en attente.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {depositsPending.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span><Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link> · départ {q.startDate ? formatTripDate(q.startDate) : '?'}</span>
                <Link href={`/admin/demandes/${q.id}#paiements`} className={btn}>Enregistrer un paiement</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="av-docs">
        <h2 id="av-docs" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Documents reçus des clients ({docQuotes.length})</h2>
        {docQuotes.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">Aucun nouveau document.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {docQuotes.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span className="font-semibold text-gray-900">{q.firstName} {q.lastName} · {q.reference}</span>
                <Link href={`/admin/demandes/${q.id}#documents`} className={btn}>Voir les documents</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={card} aria-labelledby="av-archives">
        <h2 id="av-archives" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Voyages terminés à archiver ({toArchive.length})</h2>
        {toArchive.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">Aucun voyage terminé et réglé en attente d’archivage.</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {toArchive.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <span><Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link> · {q.circuitTitle || '—'} · tout est réglé</span>
                <form action={archiveQuotes}>
                  <input type="hidden" name="ids" value={q.id} />
                  <input type="hidden" name="returnTo" value={RETURN} />
                  <FormSubmitButton label="Archiver" pendingLabel="…" className={btn} />
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
