import { StickyTabs } from '@/components/admin/StickyTabs'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CheckCircle2, EyeOff, RotateCcw, Star } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { formatTimestamp } from '@/lib/datetime'
import { TESTIMONIAL_LIMITS } from '@/lib/testimonial-limits'
import { setTestimonialStatus, updateTestimonial } from './actions'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ vue?: string }> }

const VIEWS = [
  { key: 'a-valider', label: 'À valider', status: 'PENDING' },
  { key: 'publies', label: 'Publiés', status: 'APPROVED' },
  { key: 'non-publies', label: 'Non publiés', status: 'REJECTED' },
] as const

const LANG_LABEL: Record<string, string> = { fr: 'français', en: 'anglais', it: 'italien' }

/** Témoignages écrits par les clients depuis « Mes voyages » : publication après validation de l'équipe. */
export default async function TestimonialsPage({ searchParams }: Props) {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const { vue } = await searchParams
  const view = VIEWS.find((v) => v.key === vue) ?? VIEWS[0]

  let missingTable = false
  const [counts, rows] = await Promise.all([
    prisma.customerTestimonial.groupBy({ by: ['status'], _count: { status: true } }).catch(() => {
      missingTable = true
      return []
    }),
    prisma.customerTestimonial
      .findMany({ where: { status: view.status }, orderBy: { createdAt: view.status === 'PENDING' ? 'asc' : 'desc' }, take: 100 })
      .catch(() => []),
  ])
  const countOf = (status: string) => counts.find((c) => c.status === status)?._count.status ?? 0
  // Référence et nom du client de chaque demande (demandes de test comprises : lecture directe par identifiant)
  const quotes = rows.length
    ? await Promise.all(rows.map((r) => prisma.quoteRequest.findUnique({ where: { id: r.quoteId }, select: { id: true, reference: true, firstName: true, lastName: true } })))
    : []
  const quoteById = new Map(quotes.filter(Boolean).map((q) => [q!.id, q!]))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Témoignages des clients</h1>
        <p className="mt-1 text-sm text-gray-500">
          Écrits par les clients depuis My Way ou « Mes voyages » (voyage confirmé ou terminé). Rien n’apparaît sur le site sans votre clic « Publier sur le site ».
        </p>
      </div>

      {missingTable && (
        <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          La table des témoignages n’existe pas encore : exécutez le script <strong>0027_customer_testimonials_phpmyadmin.sql</strong> dans phpMyAdmin.
        </p>
      )}

      <StickyTabs label="Témoignages" activeKey={view.key} second>
        {VIEWS.map((v) => {
          const active = v.key === view.key
          const count = countOf(v.status)
          return (
            <Link
              key={v.key}
              href={`/admin/temoignages?vue=${v.key}`}
              aria-current={active ? 'page' : undefined}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition ${active ? 'border-ink bg-ink text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'}`}
            >
              {v.label} ({count})
            </Link>
          )
        })}
      </StickyTabs>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-gray-500">
          {view.status === 'PENDING' ? 'Aucun témoignage à valider pour le moment.' : view.status === 'APPROVED' ? 'Aucun témoignage publié pour le moment.' : 'Aucun témoignage non publié.'}
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((row) => {
            const quote = quoteById.get(row.quoteId)
            return (
              <li key={row.id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {row.authorName}
                      {row.authorCountry && <span className="font-normal text-gray-500"> · {row.authorCountry}</span>}
                    </p>
                    <p className="mt-1 flex gap-0.5" aria-label={`Note : ${row.rating} sur 5`}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < row.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} aria-hidden="true" />
                      ))}
                    </p>
                  </div>
                  <p className="text-right text-xs text-gray-500">
                    Reçu le {formatTimestamp(row.createdAt, 'fr')} · en {LANG_LABEL[row.locale] || row.locale}
                    {row.reviewedAt && <><br />{row.status === 'APPROVED' ? 'Publié' : 'Traité'} le {formatTimestamp(row.reviewedAt, 'fr')}{row.reviewedBy ? ` par ${row.reviewedBy}` : ''}</>}
                  </p>
                </div>

                <blockquote className="mt-3 whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-6 text-gray-800">« {row.content} »</blockquote>

                <p className="mt-3 text-xs text-gray-500">
                  {row.circuitTitle ? <>Circuit : <strong className="font-medium text-gray-700">{row.circuitTitle}</strong> (affiché aussi sur la page de ce circuit) · </> : 'Voyage sur mesure · '}
                  {quote ? (
                    <Link href={`/admin/demandes/${quote.id}`} className="font-medium text-accent underline underline-offset-2">
                      Demande {quote.reference} ({quote.firstName} {quote.lastName})
                    </Link>
                  ) : (
                    'Demande introuvable'
                  )}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {row.status !== 'APPROVED' && (
                    <form action={setTestimonialStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="APPROVED" />
                      <input type="hidden" name="vue" value={view.key} />
                      <button className="inline-flex items-center gap-1.5 rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Publier sur le site
                      </button>
                    </form>
                  )}
                  {row.status !== 'REJECTED' && (
                    <form action={setTestimonialStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <input type="hidden" name="vue" value={view.key} />
                      <button className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        <EyeOff className="h-4 w-4" aria-hidden="true" /> {row.status === 'APPROVED' ? 'Retirer du site' : 'Ne pas publier'}
                      </button>
                    </form>
                  )}
                  {row.status !== 'PENDING' && (
                    <form action={setTestimonialStatus}>
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="status" value="PENDING" />
                      <input type="hidden" name="vue" value={view.key} />
                      <button className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Remettre à valider
                      </button>
                    </form>
                  )}
                </div>

                <details className="mt-3 rounded-lg border border-gray-200">
                  <summary className="cursor-pointer px-4 py-2 text-sm font-medium text-gray-700">Corriger (orthographe, nom affiché, pays, note)</summary>
                  <form action={updateTestimonial} className="space-y-3 border-t border-gray-200 p-4">
                    <input type="hidden" name="id" value={row.id} />
                    <input type="hidden" name="vue" value={view.key} />
                    <p className="text-xs text-amber-800">Corrections mineures seulement : ce sont les mots du client. Pour tout autre changement, demandez-lui son accord.</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="text-sm">
                        <span className="font-medium text-gray-700">Nom affiché</span>
                        <input name="authorName" required minLength={TESTIMONIAL_LIMITS.nameMin} maxLength={TESTIMONIAL_LIMITS.nameMax} defaultValue={row.authorName} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-gray-700">Pays</span>
                        <input name="authorCountry" maxLength={TESTIMONIAL_LIMITS.countryMax} defaultValue={row.authorCountry ?? ''} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
                      </label>
                      <label className="text-sm">
                        <span className="font-medium text-gray-700">Note</span>
                        <select key={row.rating} name="rating" defaultValue={row.rating} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2">
                          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
                        </select>
                      </label>
                    </div>
                    <label className="block text-sm">
                      <span className="font-medium text-gray-700">Texte</span>
                      <textarea name="content" required rows={5} minLength={TESTIMONIAL_LIMITS.contentMin} maxLength={TESTIMONIAL_LIMITS.contentMax} defaultValue={row.content} className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
                    </label>
                    <button className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft">Enregistrer la correction</button>
                  </form>
                </details>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
