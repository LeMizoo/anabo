import Link from 'next/link'
import { redirect } from 'next/navigation'
import { MailCheck } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { checkEmailAddress, emailIssues, type EmailCheck, type EmailDomainStatus } from '@/lib/email-check'
import { whatsappDigits } from '@/lib/quote-status'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'

export const dynamic = 'force-dynamic'

const MAX_QUOTES = 1000
const CONCURRENCY = 8

const VERDICT_LABELS: Record<EmailCheck['verdict'], { label: string; cls: string }> = {
  bounced: { label: 'Refusée à l’envoi', cls: 'bg-red-600 text-white' },
  domain: { label: 'Domaine invalide', cls: 'bg-red-100 text-red-800' },
  format: { label: 'Mal écrite', cls: 'bg-red-100 text-red-800' },
  typo: { label: 'Faute probable', cls: 'bg-amber-100 text-amber-900' },
  unknown: { label: 'Non vérifiable', cls: 'bg-gray-100 text-gray-700' },
  none: { label: 'Pas d’e-mail', cls: 'bg-gray-100 text-gray-700' },
  ok: { label: 'Valide', cls: 'bg-green-100 text-green-800' },
}
const ORDER: EmailCheck['verdict'][] = ['bounced', 'domain', 'format', 'typo', 'unknown', 'none', 'ok']

/**
 * Vérification groupée des adresses e-mail des clients, sans envoyer aucun message :
 * format, fautes de frappe courantes, domaine capable de recevoir des e-mails (DNS) et refus déjà signalés par Resend.
 */
export default async function VerifierEmailsPage({ searchParams }: { searchParams: Promise<{ lancer?: string; portee?: string }> }) {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const { lancer, portee } = await searchParams
  const all = portee === 'toutes'

  let results: { q: { id: string; reference: string; firstName: string; lastName: string; email: string; phone: string; archivedAt: Date | null }; check: EmailCheck }[] = []
  let truncated = false
  if (lancer) {
    const quotes = await prisma.quoteRequest.findMany({
      where: all ? {} : NOT_ARCHIVED,
      select: { id: true, reference: true, firstName: true, lastName: true, email: true, phone: true, archivedAt: true },
      orderBy: { createdAt: 'desc' },
      take: MAX_QUOTES + 1,
    })
    truncated = quotes.length > MAX_QUOTES
    const list = quotes.slice(0, MAX_QUOTES)
    const bounces = await emailIssues(list.map((q) => q.id))
    // Une seule question DNS par domaine, 8 à la fois
    const cache = new Map<string, Promise<EmailDomainStatus>>()
    results = new Array(list.length)
    let next = 0
    await Promise.all(
      Array.from({ length: CONCURRENCY }, async () => {
        while (next < list.length) {
          const i = next++
          results[i] = { q: list[i], check: await checkEmailAddress(list[i].email, bounces.get(list[i].id), cache) }
        }
      }),
    )
    results.sort((a, b) => ORDER.indexOf(a.check.verdict) - ORDER.indexOf(b.check.verdict))
  }

  const counts = ORDER.map((v) => ({ v, n: results.filter((r) => r.check.verdict === v).length })).filter((c) => c.n > 0)
  // Sans e-mail (dossier WhatsApp/téléphone) : compté, mais pas « à regarder »
  const problems = results.filter((r) => r.check.verdict !== 'ok' && r.check.verdict !== 'none')
  const okCount = results.filter((r) => r.check.verdict === 'ok').length

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href="/admin/demandes" className="text-xs font-medium text-blue-700 hover:underline">← Demandes de devis</Link>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-gray-900">
          <MailCheck className="h-6 w-6 text-accent" aria-hidden="true" /> Vérifier les adresses e-mail
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          <strong>Aucun message n’est envoyé aux clients.</strong> La plateforme contrôle le format de chaque adresse, repère les fautes de frappe courantes (gmial.com, hotmial.fr…) et vérifie que le domaine peut recevoir des e-mails. Elle signale aussi les adresses déjà refusées lors d’un envoi.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Limite : sans envoi, on ne peut pas savoir si la boîte elle-même existe (par exemple une faute dans le nom avant le @). Si un e-mail est refusé plus tard, la demande passe automatiquement en « E-mail invalide ».
        </p>
      </div>

      <form method="get" className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <input type="hidden" name="lancer" value="1" />
        <label className="flex items-center gap-2 text-sm text-gray-700">
          Demandes :
          <select name="portee" defaultValue={all ? 'toutes' : 'en-cours'} className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm">
            <option value="en-cours">en cours (non archivées)</option>
            <option value="toutes">toutes, archives comprises</option>
          </select>
        </label>
        <FormSubmitButton label={lancer ? 'Relancer la vérification' : 'Lancer la vérification'} pendingLabel="Vérification…" className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
      </form>

      {lancer && (
        <>
          <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm" aria-label="Résumé">
            <p className="text-sm text-gray-800">
              <strong>{results.length}</strong> demande(s) vérifiée(s){truncated ? ` (les ${MAX_QUOTES} plus récentes)` : ''} : <strong className="text-green-800">{okCount} valide(s)</strong>, <strong className={problems.length ? 'text-red-800' : ''}>{problems.length} à regarder</strong>.
            </p>
            {counts.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {counts.map(({ v, n }) => (
                  <span key={v} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${VERDICT_LABELS[v].cls}`}>{VERDICT_LABELS[v].label} : {n}</span>
                ))}
              </div>
            )}
          </section>

          {problems.length > 0 ? (
            <section className="rounded-xl border border-gray-200 bg-white shadow-sm" aria-labelledby="ve-problemes">
              <h2 id="ve-problemes" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Adresses à regarder ({problems.length})</h2>
              <ul className="divide-y divide-gray-100">
                {problems.map(({ q, check }) => {
                  const digits = whatsappDigits(q.phone)
                  return (
                    <li key={q.id} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <Link href={`/admin/demandes/${q.id}`} className="font-semibold text-blue-700 hover:underline">{q.firstName} {q.lastName}</Link>
                        <span className="ml-2 text-xs text-gray-500">{q.reference}{q.archivedAt ? ' · archivée' : ''}</span>
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${VERDICT_LABELS[check.verdict].cls}`}>{VERDICT_LABELS[check.verdict].label}</span>
                        <p className="break-all text-gray-800">{q.email || '—'}</p>
                        <p className="text-xs text-gray-600">{check.message}</p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {digits && q.email && check.verdict !== 'unknown' && (
                          <a
                            href={`https://wa.me/${digits}?text=${encodeURIComponent(`Bonjour ${q.firstName}, pour votre demande ${q.reference}, pouvez-vous me confirmer votre adresse e-mail ? J’ai noté : ${q.email}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-green-300 bg-white px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50"
                          >
                            WhatsApp
                          </a>
                        )}
                        {check.verdict !== 'unknown' && check.verdict !== 'none' && (
                          <Link href={`/admin/demandes/${q.id}?verifier_email=1#courriel`} className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft">Corriger</Link>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : (
            results.length > 0 && <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">Toutes les adresses vérifiées sont valides.</p>
          )}
        </>
      )}
    </div>
  )
}
