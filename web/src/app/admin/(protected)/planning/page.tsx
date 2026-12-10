import Link from 'next/link'
import { AssignShortcut } from '@/components/admin/AssignShortcut'
import { redirect } from 'next/navigation'
import { getCurrentAdmin } from '@/lib/admin-access'
import { formatAmount } from '@/lib/payment-settings'
import { prisma } from '@/lib/prisma'
import { quoteStatusColor, quoteStatusLabel } from '@/lib/quote-status'
import { driverAvailability, fleetLabel, getCapacityReport, vehicleAvailability } from '@/lib/fleet-capacity'

export const dynamic = 'force-dynamic'

const DAY = 86_400_000

type Trip = {
  id: string
  reference: string
  status: string
  client: string
  circuit: string
  start: Date
  end: Date
  days: number
  travellers: string
  vehicle: string
  driver: string | null
  phone: string
  allowance: string | null
  allowancePaidAt: Date | null
}

function tripEnd(start: Date, end: Date | null, duration: number | null) {
  if (end && end >= start) return end
  if (duration && duration > 0) return new Date(start.getTime() + (duration - 1) * DAY)
  return start
}

// Dates de voyage calendaires : UTC pour ne pas décaler d'un jour.
const fmt = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', timeZone: 'UTC' })

type Props = { searchParams: Promise<{ passes?: string; du?: string; au?: string }> }

export default async function PlanningPage({ searchParams }: Props) {
  const user = await getCurrentAdmin()
  if (!user) redirect('/admin/login')
  // Compte Chauffeur : uniquement ses voyages confirmés, sans accès aux fiches ni aux alertes.
  const isDriver = user.role === 'CHAUFFEUR'

  const { passes, du, au } = await searchParams
  // « Qui est libre ? » : chauffeurs disponibles sur une période choisie (retour à vide compris).
  const parseDay = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00.000Z`) : null)
  const askFrom = parseDay(du)
  const askTo = parseDay(au) ?? askFrom
  const askValid = !!askFrom && !!askTo && askTo >= askFrom
  const availability = !isDriver && askValid ? await driverAvailability(askFrom!, askTo!) : null
  const vehiclesFree = !isDriver && askValid ? await vehicleAvailability(askFrom!, askTo!).catch(() => null) : null
  const showPast = passes === '1'
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z')

  const quotes = await prisma.quoteRequest.findMany({
    where: isDriver
      ? { status: 'CONFIRME', startDate: { not: null }, archivedAt: null, assignedDriverId: user.driverId ?? '__aucun__' }
      : { status: { in: ['CONFIRME', 'DEVIS_ENVOYE'] }, startDate: { not: null } },
    orderBy: { startDate: 'asc' },
    select: {
      id: true, reference: true, status: true, firstName: true, lastName: true,
      circuitTitle: true, circuitSlug: true, startDate: true, endDate: true,
      selectedDurationDays: true, adults: true, children: true,
      vehicleLabel: true, vehicleCount: true, assignedDriverId: true, assignedVehicleId: true, phone: true,
      driverAmount: true, driverPaidAt: true, quoteCurrency: true,
    },
  })
  const [report, drivers] = await Promise.all([
    isDriver ? Promise.resolve({ shortages: [], driverConflicts: [], capacity: 0, activeDrivers: 0 } as unknown as Awaited<ReturnType<typeof getCapacityReport>>) : getCapacityReport(),
    prisma.driver.findMany({ select: { id: true, name: true } }),
  ])
  const driverName = new Map(drivers.map((d) => [d.id, d.name]))
  const units = await prisma.fleetVehicle.findMany({ select: { id: true, registration: true } }).catch(() => [] as { id: string; registration: string }[])
  const registrationOf = new Map(units.map((u) => [u.id, u.registration]))

  const trips: Trip[] = quotes
    .map((q) => {
      const start = q.startDate as Date
      const end = tripEnd(start, q.endDate, q.selectedDurationDays)
      return {
        id: q.id,
        reference: q.reference,
        status: q.status,
        client: `${q.firstName} ${q.lastName}`,
        circuit: q.circuitTitle || q.circuitSlug || 'Circuit à définir',
        start,
        end,
        days: Math.round((end.getTime() - start.getTime()) / DAY) + 1,
        travellers: `${q.adults} ad.${q.children ? ` / ${q.children} enf.` : ''}`,
        vehicle: q.vehicleLabel ? `${q.vehicleLabel}${q.assignedVehicleId && registrationOf.get(q.assignedVehicleId) ? ` · ${registrationOf.get(q.assignedVehicleId)}` : ''}${q.vehicleCount > 1 ? ` ×${q.vehicleCount}` : ''}` : '—',
        driver: q.assignedDriverId ? driverName.get(q.assignedDriverId) || null : null,
        phone: q.phone,
        allowance: q.driverAmount ? formatAmount(q.driverAmount, q.quoteCurrency) : null,
        allowancePaidAt: q.driverPaidAt,
      }
    })
    .filter((t) => showPast || t.end >= today)

  // Voyages confirmés en manque de véhicule/chauffeur (renfort nécessaire).
  const confirmed = trips.filter((t) => t.status === 'CONFIRME')
  const overlaps = new Map<string, string[]>()
  for (const shortage of report.shortages) {
    for (const trip of shortage.trips) {
      const others = shortage.trips.filter((o) => o.id !== trip.id).map((o) => o.reference)
      overlaps.set(trip.id, [...new Set([...(overlaps.get(trip.id) || []), ...others])])
    }
  }

  const byMonth = new Map<string, Trip[]>()
  for (const trip of trips) {
    const key = trip.start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    byMonth.set(key, [...(byMonth.get(key) || []), trip])
  }

  const upcomingConfirmed = confirmed.filter((t) => t.end >= today)
  const busyDays = upcomingConfirmed.reduce((sum, t) => sum + t.days, 0)
  const next = upcomingConfirmed.find((t) => t.start >= today)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{isDriver ? 'Mes voyages' : 'Planning des voyages'}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isDriver ? `Voyages confirmés qui vous sont affectés, ${user.name}.` : 'Voyages confirmés et devis envoyés ayant une date de départ.'}
          </p>
        </div>
        <Link
          href={showPast ? '/admin/planning' : '/admin/planning?passes=1'}
          className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {showPast ? 'Masquer les voyages passés' : 'Afficher aussi les voyages passés'}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Voyages confirmés à venir</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl text-gray-900">{upcomingConfirmed.length}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-5">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Jours de route réservés</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl text-gray-900">{busyDays}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:col-span-1 sm:p-5">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Prochain départ</p>
          <p className="mt-1 text-lg font-bold text-gray-900">
            {next ? `${fmt(next.start)} — ${next.client}` : 'Aucun'}
          </p>
        </div>
      </div>

      {!isDriver && (
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="free-drivers-title">
          <h2 id="free-drivers-title" className="text-lg font-semibold text-gray-900">Qui est libre ?</h2>
          <p className="mt-1 text-xs text-gray-500">Chauffeurs actifs sans voyage confirmé sur la période (jours de retour à vide compris).</p>
          <form method="get" className="mt-3 grid grid-cols-2 items-end gap-2 sm:flex sm:flex-wrap sm:gap-3">
            {showPast && <input type="hidden" name="passes" value="1" />}
            <label className="text-xs font-medium text-gray-600">Du
              <input type="date" name="du" defaultValue={du || ''} required className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            </label>
            <label className="text-xs font-medium text-gray-600">Au
              <input type="date" name="au" defaultValue={au || ''} className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm" />
            </label>
            <button type="submit" className="col-span-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft sm:col-span-1">Chercher</button>
          </form>
          {du && !askValid && <p className="mt-3 text-sm text-red-700">Dates invalides : la date de fin doit suivre la date de début.</p>}
          {vehiclesFree && vehiclesFree.length > 0 && (
            <>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">Véhicules</h3>
              <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-100">
                {vehiclesFree.map((v) => (
                  <li key={v.id} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${v.free ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{v.free ? 'Libre' : 'Occupé'}</span>
                      <strong className="text-gray-900">{fleetLabel(v)}</strong>
                      <span className="text-gray-500">{v.seats ? ` · ${v.seats} pl.` : ''}{v.defaultDriverName ? ` · titulaire ${v.defaultDriverName}${v.defaultDriverFree ? '' : ' (occupé)'}` : ' · sans titulaire'}</span>
                    </span>
                    {!v.free && (
                      <span className="text-xs text-gray-600">
                        {v.busyWith.map((t, i) => (
                          <span key={t.id}>{i > 0 && ', '}<Link href={`/admin/demandes/${t.id}`} className="text-blue-700 hover:underline">{t.client}</Link> du {fmt(t.start)} au {fmt(t.end)}</span>
                        ))}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">Chauffeurs</h3>
            </>
          )}
          {availability && (
            <ul className="mt-4 divide-y divide-gray-100 rounded-lg border border-gray-100">
              {availability.length === 0 && <li className="p-3 text-sm text-gray-500">Aucun chauffeur actif.</li>}
              {availability.map((d) => (
                <li key={d.id} className="flex flex-col gap-1 p-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <span>
                    <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-semibold ${d.free ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{d.free ? 'Libre' : 'Occupé'}</span>
                    <strong className="text-gray-900">{d.name}</strong>
                    {d.isTemporary && <span className="ml-1 text-xs text-amber-800">(renfort)</span>}
                    <span className="text-gray-500">{d.vehicleLabel ? ` · ${d.vehicleLabel}` : ''}{d.vehicleSeats ? ` · ${d.vehicleSeats} pl.` : ''}</span>
                  </span>
                  <span className="text-xs text-gray-600">
                    {d.free
                      ? d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-blue-700 hover:underline">{d.phone}</a>
                      : d.busyWith.map((t, i) => (
                          <span key={t.id}>{i > 0 && ', '}<Link href={`/admin/demandes/${t.id}`} className="text-blue-700 hover:underline">{t.client}</Link> du {fmt(t.start)} au {fmt(t.end)}</span>
                        ))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {isDriver && !user.driverId && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Votre compte n’est relié à aucune fiche chauffeur : demandez à l’administrateur de le relier depuis la page Utilisateurs pour voir vos voyages.
        </p>
      )}

      {report.shortages.length > 0 && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-950">
          <p className="text-base font-semibold">
            {report.shortages.length === 1 ? 'Des voyages confirmés se chevauchent' : `${report.shortages.length} périodes où des voyages confirmés se chevauchent`}
          </p>
          <p className="mt-1">
            Disponibles : {report.capacity} véhicule(s)/chauffeur(s) actif(s){report.activeDrivers === 0 ? ' (aucun chauffeur enregistré : un seul véhicule compté)' : ''}.
            Pour honorer toutes les demandes, ajoutez temporairement des véhicules et chauffeurs.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {report.shortages.map((s) => (
              <li key={s.start.toISOString()}>
                <strong>{fmt(s.start)} → {fmt(s.end)}</strong> : {s.required} véhicule(s) nécessaires, {s.capacity} disponible(s) —
                il manque <strong>{s.missing}</strong> véhicule(s)/chauffeur(s) ({s.trips.map((t) => `${t.reference} · ${t.client}`).join(' ; ')}).
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/admin/parc?onglet=chauffeurs&new=1&temporaire=1" className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">
              Ajouter un chauffeur / véhicule de renfort
            </Link>
            <Link href="/admin/parc?onglet=chauffeurs" className="rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-100">
              Gérer les chauffeurs
            </Link>
          </div>
        </div>
      )}

      {report.driverConflicts.length > 0 && (
        <div role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-950">
          <strong>Double affectation :</strong>{' '}
          {report.driverConflicts.map((c) => `${c.driverName} est affecté(e) à ${c.references.join(' et ')} sur des dates qui se chevauchent`).join(' ; ')}.
          Réaffectez l’un des voyages depuis sa fiche.
        </div>
      )}

      {byMonth.size === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
          Aucun voyage planifié pour le moment.
        </p>
      ) : (
        [...byMonth.entries()].map(([month, monthTrips]) => (
          <section key={month} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <h2 className="border-b border-gray-200 bg-gray-50 px-5 py-3 text-sm font-semibold uppercase tracking-wide text-gray-700">
              {month} <span className="font-normal text-gray-500">({monthTrips.length})</span>
            </h2>
            <ul className="divide-y divide-gray-100">
              {monthTrips.map((trip) => (
                <li key={trip.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-28 shrink-0 text-sm">
                      <p className="font-semibold text-gray-900">{fmt(trip.start)} → {fmt(trip.end)}</p>
                      <p className="text-xs text-gray-500">{trip.days} jour{trip.days > 1 ? 's' : ''}</p>
                    </div>
                    <div className="text-sm">
                      {isDriver ? (
                        <span className="font-semibold text-gray-900">{trip.client}</span>
                      ) : (
                        <Link href={`/admin/demandes/${trip.id}`} className="font-semibold text-blue-700 hover:underline">
                          {trip.client}
                        </Link>
                      )}{' '}
                      <span className="text-gray-500">· {trip.reference}</span>
                      <p className="text-gray-600">{trip.circuit}</p>
                      <p className="text-xs text-gray-500">
                        {trip.travellers} ·{' '}
                        {trip.vehicle !== '—' ? trip.vehicle : <><span className="text-orange-700">véhicule non choisi</span>{!isDriver && <AssignShortcut href={`/admin/demandes/${trip.id}#affectation`} kind="vehicle" label="Choisir le véhicule" />}</>}
                      </p>
                      {isDriver && trip.allowance && (
                        <p className="text-xs text-gray-700">
                          Votre indemnité : <strong>{trip.allowance}</strong>{' '}
                          {trip.allowancePaidAt
                            ? <span className="rounded-full bg-green-100 px-2 py-0.5 font-semibold text-green-800">versée le {fmt(trip.allowancePaidAt)}</span>
                            : <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">à verser</span>}
                        </p>
                      )}
                      {isDriver && trip.phone && (
                        <a href={`tel:${trip.phone.replace(/[^\d+]/g, '')}`} className="text-xs font-medium text-blue-700 hover:underline">Client : {trip.phone}</a>
                      )}
                      <p className={`text-xs ${trip.driver ? 'text-gray-600' : 'text-orange-700'}`}>
                        Chauffeur : {trip.driver || <>non affecté{!isDriver && <AssignShortcut href={`/admin/demandes/${trip.id}#affectation`} kind="driver" />}</>}
                      </p>
                      {overlaps.has(trip.id) && (
                        <p className="mt-1 text-xs font-semibold text-red-700">
                          Renfort nécessaire, chevauche : {overlaps.get(trip.id)?.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-center ${trip.status === 'CONFIRME' && trip.end < today ? 'bg-slate-700 text-white' : quoteStatusColor(trip.status)}`}>
                    {trip.status === 'CONFIRME' && trip.end < today ? 'Terminé' : quoteStatusLabel(trip.status)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
