import { expireOutdatedQuotes } from '@/lib/quote-expiry'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { formatMgDateTime, formatTripDate } from '@/lib/datetime'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ArrowRight, FileText, CheckCircle, Clock, TrendingUp, CalendarDays, BellRing } from 'lucide-react'
import DashboardCharts from './DashboardCharts'
import { isTripFinished } from '@/lib/trip-status'
import { quoteStatusColor, quoteStatusLabel, statusRank } from '@/lib/quote-status'
import { getCapacityReport } from '@/lib/fleet-capacity'
import { getCurrentAdmin } from '@/lib/admin-access'
import { isRightClickDisabled } from '@/lib/site-protection'
import { RightClickToggle } from './RightClickToggle'
import { CONTACT_SOURCES, CONTACT_SOURCE_LABELS, SERVICE_TYPES, SERVICE_TYPE_LABELS, effectiveContactSource, effectiveServiceType } from '@/lib/commercial'

export const dynamic = 'force-dynamic'

const DAY = 86_400_000

export default async function AdminDashboardPage() {
  const session = await auth()
  if (!session) redirect('/admin/login')

  const now = new Date()
  const today = new Date(now.toISOString().slice(0, 10) + 'T00:00:00.000Z')
  const in60Days = new Date(today.getTime() + 60 * DAY)
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
  const twelveMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1))

  await expireOutdatedQuotes()
  const [
    totalQuotes, newQuotes, thisMonth, confirmedCount, lostCount,
    toReply, toFollowUp, upcoming, recentQuotes, lastYear, statusCounts,
  ] = await Promise.all([
    prisma.quoteRequest.count(),
    prisma.quoteRequest.count({ where: { ...NOT_ARCHIVED, status: 'NOUVEAU' } }),
    prisma.quoteRequest.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.quoteRequest.count({ where: { status: 'CONFIRME' } }),
    prisma.quoteRequest.count({ where: { status: 'PERDU' } }),
    prisma.quoteRequest.findMany({
      where: { ...NOT_ARCHIVED, status: 'NOUVEAU' },
      orderBy: { createdAt: 'asc' },
      take: 5,
      select: { id: true, reference: true, firstName: true, lastName: true, createdAt: true },
    }),
    prisma.quoteRequest.findMany({
      where: { ...NOT_ARCHIVED, status: 'DEVIS_ENVOYE', quoteSentAt: { lt: new Date(now.getTime() - 7 * DAY) } },
      orderBy: { quoteSentAt: 'asc' },
      take: 5,
      select: { id: true, reference: true, firstName: true, lastName: true, quoteSentAt: true },
    }),
    prisma.quoteRequest.findMany({
      where: { ...NOT_ARCHIVED, status: { in: ['CONFIRME', 'DEVIS_ENVOYE'] }, startDate: { gte: today, lte: in60Days } },
      orderBy: { startDate: 'asc' },
      take: 6,
      select: { id: true, reference: true, firstName: true, lastName: true, startDate: true, status: true, circuitTitle: true, adults: true, children: true },
    }),
    prisma.quoteRequest.findMany({ where: NOT_ARCHIVED, take: 5, orderBy: { createdAt: 'desc' } }),
    prisma.quoteRequest.findMany({ where: { createdAt: { gte: twelveMonthsAgo } }, select: { createdAt: true, serviceType: true, contactSource: true, circuitSlug: true, vehicleCode: true } }),
    prisma.quoteRequest.groupBy({ by: ['status'], _count: { status: true } }),
  ])

  const capacity = await getCapacityReport()
  const currentAdmin = await getCurrentAdmin()
  const isSuperAdmin = currentAdmin?.role === 'SUPER_ADMIN'
  const rightClickDisabled = isSuperAdmin ? await isRightClickDisabled() : false

  // 12 derniers mois, dans l'ordre chronologique (mois + année).
  const chartData = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1))
    const count = lastYear.filter(
      (q) => q.createdAt.getUTCFullYear() === d.getUTCFullYear() && q.createdAt.getUTCMonth() === d.getUTCMonth(),
    ).length
    return { name: d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit', timeZone: 'UTC' }), demandes: count }
  })

  // « Terminé » (calculé) : confirmés dont le retour est passé, séparés des « Confirmé » à venir
  const confirmedTrips = await prisma.quoteRequest.findMany({ where: { status: 'CONFIRME' }, select: { status: true, startDate: true, endDate: true, acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true } })
  const finishedCount = confirmedTrips.filter((q) => isTripFinished(q)).length
  const statusData = statusCounts
    .map((item): { name: string; value: number } => ({ name: item.status, value: item.status === 'CONFIRME' ? item._count.status - finishedCount : item._count.status }))
    .concat(finishedCount ? [{ name: 'TERMINE', value: finishedCount }] : [])
    .filter((item) => item.value > 0)
    // Même ordre que partout dans l'Admin : Nouveau → Contacté → Devis envoyé → Confirmé → Terminé, puis Perdu
    .sort((a, b) => statusRank(a.name) - statusRank(b.name))
    .filter((item) => item.value > 0)
  const decided = confirmedCount + lostCount
  const conversion = decided > 0 ? Math.round((confirmedCount / decided) * 100) : null
  const ageLabel = (date: Date) => {
    const days = Math.floor((now.getTime() - date.getTime()) / DAY)
    return days === 0 ? "aujourd'hui" : `il y a ${days} j`
  }

  const cards = [
    { label: 'Total des demandes', value: totalQuotes, icon: FileText, color: 'bg-blue-50 text-blue-600' },
    { label: 'Ce mois-ci', value: thisMonth, icon: TrendingUp, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'Nouvelles (à traiter)', value: newQuotes, icon: Clock, color: 'bg-orange-50 text-orange-600' },
    {
      label: 'Taux de conversion',
      value: conversion === null ? '—' : `${conversion} %`,
      hint: `${confirmedCount} confirmé(s) / ${decided} décidé(s)`,
      icon: CheckCircle,
      color: 'bg-green-50 text-green-600',
    },
  ]

  // Salutation selon l'heure de Madagascar (UTC+3) et prénom de la personne connectée.
  const mgHour = (now.getUTCHours() + 3) % 24
  const greeting = mgHour >= 18 || mgHour < 4 ? 'Bonsoir' : 'Bonjour'
  const firstName = (session.user?.name || '').trim().split(/\s+/)[0] || ''

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="mt-1 text-gray-700">
            {greeting}{firstName ? `, ${firstName}` : ''} !{' '}
            <span className="text-gray-500">
              {newQuotes === 0
                ? 'Aucune nouvelle demande : tout est à jour.'
                : newQuotes === 1
                  ? 'Une nouvelle demande vous attend.'
                  : `${newQuotes} nouvelles demandes vous attendent.`}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/planning" className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 font-medium text-gray-700 shadow-sm hover:bg-gray-50">
            <CalendarDays className="w-4 h-4" /> Planning
          </Link>
          <Link href="/admin/demandes" className="flex items-center gap-2 rounded-lg bg-ink px-5 py-2.5 font-medium text-white shadow-sm transition-colors hover:bg-ink-soft">
            Voir toutes les demandes <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Réglage réservé au SUPER_ADMIN : protection du clic droit sur le site public */}
      {isSuperAdmin && <RightClickToggle initial={rightClickDisabled} />}

      {capacity.shortages.length > 0 && (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-950 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="font-semibold">
              {capacity.shortages.length} période(s) où des voyages confirmés se chevauchent
            </p>
            <p>
              Il manque jusqu’à {Math.max(...capacity.shortages.map((s) => s.missing))} véhicule(s)/chauffeur(s) :
              ajoutez-en temporairement pour honorer toutes les demandes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:shrink-0">
            <Link href="/admin/planning" className="rounded-lg border border-red-300 bg-white px-3 py-2 font-semibold text-red-800 hover:bg-red-100">Voir le planning</Link>
            <Link href="/admin/parc?onglet=chauffeurs&new=1&temporaire=1" className="rounded-lg bg-red-700 px-3 py-2 font-semibold text-white hover:bg-red-800">Ajouter un renfort</Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 md:gap-6">
        {cards.map((card) => (
          <div key={card.label} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className={`rounded-lg p-4 ${card.color}`}>
              <card.icon className="w-6 h-6" />
            </div>
            <div>
              <p className="mb-1 text-sm font-medium text-gray-500">{card.label}</p>
              <p className="text-3xl font-bold text-gray-900">{card.value}</p>
              {card.hint && <p className="text-xs text-gray-500">{card.hint}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
            <BellRing className="h-5 w-5 text-orange-500" /> À répondre
          </h2>
          {toReply.length === 0 ? (
            <p className="text-sm text-gray-500">Aucune nouvelle demande en attente. 👍</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {toReply.map((q) => (
                <li key={q.id} className="flex justify-between gap-2">
                  <Link href={`/admin/demandes/${q.id}`} className="font-medium text-blue-700 hover:underline">
                    {q.firstName} {q.lastName}
                  </Link>
                  <span className={Date.now() - q.createdAt.getTime() > DAY ? 'font-semibold text-red-600' : 'text-gray-500'}>
                    {ageLabel(q.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center justify-between gap-2 text-lg font-semibold text-gray-900">
            <span className="flex items-center gap-2"><Clock className="h-5 w-5 text-purple-500" /> Devis à relancer</span>
            <Link href="/admin/demandes?suivi=relance" className="text-sm font-medium text-blue-600 hover:underline">Tout voir</Link>
          </h2>
          {toFollowUp.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun devis envoyé depuis plus de 7 jours sans réponse.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {toFollowUp.map((q) => (
                <li key={q.id} className="flex justify-between gap-2">
                  <Link href={`/admin/demandes/${q.id}`} className="font-medium text-blue-700 hover:underline">
                    {q.firstName} {q.lastName}
                  </Link>
                  <span className="text-gray-500">envoyé {q.quoteSentAt ? ageLabel(q.quoteSentAt) : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
          <h2 className="mb-4 flex items-center justify-between gap-2 text-lg font-semibold text-gray-900">
            <span className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-green-600" /> Départs (60 j)</span>
            <Link href="/admin/planning" className="text-sm font-medium text-blue-600 hover:underline">Planning</Link>
          </h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun départ prévu dans les 60 prochains jours.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {upcoming.map((q) => (
                <li key={q.id} className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/admin/demandes/${q.id}`} className="font-medium text-blue-700 hover:underline">
                      {q.firstName} {q.lastName}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {formatTripDate(q.startDate)} · {q.adults + q.children} pers.
                    </p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${quoteStatusColor(q.status)}`}>
                    {quoteStatusLabel(q.status)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <DashboardCharts data={chartData} statusData={statusData} />

      {/* Phase 3 : répartition des demandes des 12 derniers mois par prestation et par origine */}
      <section className="grid gap-6 md:grid-cols-2">
        {[
          { title: 'Demandes par prestation (12 mois)', rows: SERVICE_TYPES.map((value) => ({ label: SERVICE_TYPE_LABELS[value].fr, count: lastYear.filter((q) => effectiveServiceType(q) === value).length })) },
          { title: 'Demandes par origine (12 mois)', rows: CONTACT_SOURCES.map((value) => ({ label: CONTACT_SOURCE_LABELS[value], count: lastYear.filter((q) => effectiveContactSource(q) === value).length })) },
        ].map((card) => {
          const max = Math.max(1, ...card.rows.map((row) => row.count))
          return (
            <div key={card.title} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <h2 className="mb-4 font-semibold text-gray-900">{card.title}</h2>
              <ul className="space-y-2">
                {card.rows.map((row) => (
                  <li key={row.label} className="text-sm">
                    <div className="flex justify-between text-gray-700"><span>{row.label}</span><span className="font-semibold">{row.count}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-gray-100"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${(row.count / max) * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 p-4 md:p-6">
          <h2 className="text-lg font-semibold text-gray-900">Dernières demandes reçues</h2>
          <Link href="/admin/demandes" className="text-sm font-medium text-blue-600 hover:underline">Tout voir</Link>
        </div>
        {/* Mobile : une carte par demande (pas de défilement horizontal). */}
        <ul className="divide-y divide-gray-100 lg:hidden">
          {recentQuotes.map((quote) => (
            <li key={quote.id}>
              <Link href={`/admin/demandes/${quote.id}`} className="block px-4 py-3 hover:bg-gray-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-gray-900">{quote.reference}</span>
                  <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${quoteStatusColor(quote.status)}`}>
                    {quoteStatusLabel(quote.status)}
                  </span>
                </div>
                <div className="mt-1 text-sm text-gray-700">{quote.firstName} {quote.lastName}{quote.country ? ` · ${quote.country}` : ''}</div>
                <div className="mt-0.5 text-xs text-gray-500">{formatMgDateTime(quote.createdAt)}</div>
              </Link>
            </li>
          ))}
          {recentQuotes.length === 0 && <li className="px-4 py-6 text-center text-sm text-gray-500">Aucune demande pour le moment.</li>}
        </ul>
        <div className="hidden w-full overflow-x-auto lg:block">
          <table className="w-full text-left text-sm text-gray-600">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Référence</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">Date</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentQuotes.map((quote) => (
                <tr key={quote.id} className="transition-colors hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{quote.reference}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{quote.firstName} {quote.lastName}</div>
                    <div className="text-xs text-gray-500">{quote.country || '—'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${quoteStatusColor(quote.status)}`}>
                      {quoteStatusLabel(quote.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                    {formatMgDateTime(quote.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/demandes/${quote.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-100 hover:text-blue-800"
                    >
                      Ouvrir
                    </Link>
                  </td>
                </tr>
              ))}
              {recentQuotes.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">Aucune demande pour le moment.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
