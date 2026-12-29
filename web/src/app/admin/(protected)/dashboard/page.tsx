import { expireOutdatedQuotes } from '@/lib/quote-expiry'
import { NOT_ARCHIVED } from '@/lib/quote-archive'
import { formatTripDate } from '@/lib/datetime'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { BarChart3, ChevronDown, FileText, CheckCircle, Clock, TrendingUp, CalendarDays, BellRing } from 'lucide-react'
import DashboardCharts from './DashboardCharts'
import { isTripFinished } from '@/lib/trip-status'
import { quoteStatusColor, quoteStatusLabel, STATUS_DISPLAY_ORDER } from '@/lib/quote-status'
import { getCapacityReport } from '@/lib/fleet-capacity'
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
    toReply, toFollowUp, upcoming, lastYear, statusCounts,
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
    prisma.quoteRequest.findMany({ where: { createdAt: { gte: twelveMonthsAgo } }, select: { createdAt: true, serviceType: true, contactSource: true, circuitSlug: true, vehicleCode: true } }),
    prisma.quoteRequest.groupBy({ by: ['status'], _count: { status: true } }),
  ])

  const capacity = await getCapacityReport()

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
  // Tous les statuts, même à 0 (18/12/2026 : un statut vide n'est plus masqué), dans l'ordre de l'Admin :
  // Nouveau → Contacté → Devis envoyé → Confirmé → Terminé, puis Perdu
  const countOf = (status: string) => statusCounts.find((item) => item.status === status)?._count.status || 0
  const statusData = STATUS_DISPLAY_ORDER.map((name) => ({
    name,
    value: name === 'TERMINE' ? finishedCount : name === 'CONFIRME' ? countOf('CONFIRME') - finishedCount : countOf(name),
  }))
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
      </div>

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

      {/* Chiffres : repliés, pour garder en premier ce qui attend une réponse */}
      <details className="group rounded-xl border border-gray-200 bg-white shadow-sm">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 text-lg font-semibold text-gray-900">
          <BarChart3 className="h-5 w-5 text-accent" aria-hidden="true" />
          <span className="flex-1">Chiffres et statistiques</span>
          <ChevronDown className="h-5 w-5 text-gray-500 transition group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-6 border-t border-gray-100 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <div key={card.label} className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className={`rounded-lg p-3 ${card.color}`}>
                  <card.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="mb-1 text-sm font-medium text-gray-500">{card.label}</p>
                  <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                  {card.hint && <p className="text-xs text-gray-500">{card.hint}</p>}
                </div>
              </div>
            ))}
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
        </div>
      </details>
    </div>
  )
}
