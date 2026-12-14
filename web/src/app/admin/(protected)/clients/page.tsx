import Link from 'next/link'
import { ClientAvatar } from '@/components/admin/ClientAvatar'
import { redirect } from 'next/navigation'
import { Search } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { listClients } from '@/lib/crm-clients'
import { CONTACT_SOURCE_LABELS } from '@/lib/commercial'
import { formatAmount } from '@/lib/payment-settings'
import { formatTripDate } from '@/lib/datetime'

export const dynamic = 'force-dynamic'

const PER_PAGE = 25

type Props = { searchParams: Promise<{ q?: string; page?: string }> }

/** Vue clients : demandes regroupées par client (e-mail, sinon téléphone). */
export default async function ClientsPage({ searchParams }: Props) {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const { q, page } = await searchParams
  const search = (q || '').trim().slice(0, 100)
  const clients = await listClients(search)
  const totalPages = Math.max(1, Math.ceil(clients.length / PER_PAGE))
  const current = Math.min(totalPages, Math.max(1, Number(page) || 1))
  const rows = clients.slice((current - 1) * PER_PAGE, current * PER_PAGE)
  const repeat = clients.filter((c) => c.quotes > 1).length
  const withTrip = clients.filter((c) => c.confirmed > 0).length
  const pageHref = (p: number) => `/admin/clients?${new URLSearchParams({ ...(search ? { q: search } : {}), page: String(p) })}`

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Clients</h1>
        <p className="mt-1 text-sm text-gray-500">Toutes les demandes regroupées par client (même e-mail, ou même téléphone pour les dossiers sans e-mail).</p>
      </div>

      <dl className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          ['Clients', clients.length],
          ['Avec au moins un voyage confirmé', withTrip],
          ['Plusieurs demandes', repeat],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
            <dt className="text-[11px] font-medium uppercase leading-tight tracking-wide text-gray-500 sm:text-xs">{label}</dt>
            <dd className="mt-1 text-2xl font-bold text-gray-900">{value}</dd>
          </div>
        ))}
      </dl>

      <form className="flex max-w-xl gap-2" role="search">
        <label className="sr-only" htmlFor="client-search">Rechercher un client</label>
        <input id="client-search" name="q" defaultValue={search} placeholder="Nom, e-mail ou téléphone" className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20" />
        <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft">
          <Search className="h-4 w-4" aria-hidden="true" /> Rechercher
        </button>
      </form>

      <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white shadow-sm sm:hidden">
        {rows.length === 0 && <li className="px-4 py-8 text-center text-sm text-gray-500">Aucun client{search ? ' ne correspond à cette recherche' : ''}.</li>}
        {rows.map((c) => (
          <li key={c.key}>
            <Link href={`/admin/clients/${encodeURIComponent(c.key)}`} className="block px-4 py-3 text-sm hover:bg-gray-50">
              <span className="flex items-center justify-between gap-2">
                <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-blue-700"><ClientAvatar size="sm" name={c.name || '?'} /> <span className="truncate">{c.name || '—'}</span></span>
                <span className="shrink-0 text-xs text-gray-500">{formatTripDate(c.lastActivity)}</span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-gray-600">{[c.email, c.phone, c.country].filter(Boolean).join(' · ')}</span>
              <span className="mt-1 block text-xs text-gray-700">
                {c.quotes} demande(s) · {c.confirmed} confirmée(s){Object.keys(c.revenue).length ? ` · ${Object.entries(c.revenue).map(([cur, total]) => formatAmount(total, cur)).join(' + ')}` : ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm sm:block">
        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-4 py-3">Client</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3 text-center">Demandes</th>
              <th className="px-4 py-3 text-center">Confirmées</th>
              <th className="px-4 py-3">Montant confirmé</th>
              <th className="px-4 py-3">Origine</th>
              <th className="px-4 py-3">Dernière activité</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">Aucun client{search ? ' ne correspond à cette recherche' : ''}.</td></tr>
            )}
            {rows.map((c) => (
              <tr key={c.key} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/admin/clients/${encodeURIComponent(c.key)}`} className="inline-flex items-center gap-2 font-semibold text-blue-700 hover:underline">
                    <ClientAvatar size="sm" name={c.name || '?'} /> {c.name || '—'}
                  </Link>
                  {c.country && <p className="text-xs text-gray-500">{c.country}</p>}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {c.email && <p className="truncate">{c.email}</p>}
                  {c.phone && <p className="text-xs text-gray-500">{c.phone}</p>}
                </td>
                <td className="px-4 py-3 text-center">{c.quotes}</td>
                <td className="px-4 py-3 text-center">{c.confirmed}</td>
                <td className="px-4 py-3">{Object.entries(c.revenue).map(([cur, total]) => formatAmount(total, cur)).join(' + ') || '—'}</td>
                <td className="px-4 py-3 text-xs text-gray-600">{c.sources.map((s) => CONTACT_SOURCE_LABELS[s]).join(', ')}</td>
                <td className="px-4 py-3 text-gray-600">{formatTripDate(c.lastActivity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Pagination">
          {current > 1 ? <Link href={pageHref(current - 1)} className="text-blue-700 hover:underline">← Précédent</Link> : <span />}
          <span className="text-gray-500">Page {current} / {totalPages}</span>
          {current < totalPages ? <Link href={pageHref(current + 1)} className="text-blue-700 hover:underline">Suivant →</Link> : <span />}
        </nav>
      )}
    </div>
  )
}
