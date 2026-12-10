import Link from 'next/link'
import { AssignShortcut } from '@/components/admin/AssignShortcut'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getCapacityReport, tripEnd } from '@/lib/fleet-capacity'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { deleteDriver, deleteFleetVehicle, saveDriver, saveFleetVehicle, toggleDriver, toggleFleetVehicle } from './actions'

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ ok?: string; erreur?: string; new?: string; temporaire?: string; modifier?: string }> }

type DriverFormValues = {
  id?: string
  name?: string
  phone?: string | null
  email?: string | null
  languages?: string | null
  licenseNumber?: string | null
  vehicleLabel?: string | null
  vehicleSeats?: number | null
  isTemporary?: boolean
  notes?: string | null
}

const input =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-blue-100'

function DriverFields({ values = {} }: { values?: DriverFormValues }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <label className="text-sm font-medium text-gray-700">
        Nom complet *
        <input name="name" required maxLength={150} defaultValue={values.name || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Téléphone / WhatsApp
        <input name="phone" maxLength={40} defaultValue={values.phone || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        E-mail
        <input name="email" type="email" maxLength={191} defaultValue={values.email || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Langues parlées
        <input name="languages" maxLength={191} placeholder="Malagasy, français, anglais…" defaultValue={values.languages || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        N° de permis
        <input name="licenseNumber" maxLength={80} defaultValue={values.licenseNumber || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Véhicule fourni
        <input name="vehicleLabel" maxLength={150} placeholder="Toyota Prado 4x4, minibus…" defaultValue={values.vehicleLabel || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Places passagers
        <input name="vehicleSeats" type="number" min={1} max={60} defaultValue={values.vehicleSeats ?? ''} className={input} />
      </label>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-gray-700">
        <input type="checkbox" name="isTemporary" defaultChecked={values.isTemporary} className="h-4 w-4" />
        Renfort temporaire (pour les périodes chargées)
      </label>
      <label className="text-sm font-medium text-gray-700 sm:col-span-2">
        Notes internes
        <textarea name="notes" rows={2} maxLength={5000} defaultValue={values.notes || ''} className={input} />
      </label>
    </div>
  )
}

function FleetFields({
  values,
  types,
  drivers,
}: {
  values?: { id: string; vehicleTypeCode: string; registration: string; nickname: string | null; defaultDriverId: string | null; notes: string | null }
  types: { code: string; name: string; capacity: number }[]
  drivers: { id: string; name: string; active: boolean; isTemporary: boolean }[]
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {values?.id && <input type="hidden" name="id" value={values.id} />}
      <label className="text-sm font-medium text-gray-700">
        Modèle *
        <select name="vehicleTypeCode" required defaultValue={values?.vehicleTypeCode || ''} className={input}>
          <option value="" disabled>Choisir…</option>
          {types.map((t) => <option key={t.code} value={t.code}>{t.name} — {t.capacity} pl.</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-gray-700">
        Immatriculation *
        <input name="registration" required maxLength={30} placeholder="1234 TBA" defaultValue={values?.registration || ''} className={`${input} font-mono uppercase`} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Chauffeur titulaire
        <select name="defaultDriverId" defaultValue={values?.defaultDriverId || ''} className={input}>
          <option value="">— Aucun —</option>
          {drivers.filter((d) => d.active || d.id === values?.defaultDriverId).map((d) => <option key={d.id} value={d.id}>{d.name}{d.isTemporary ? ' (renfort)' : ''}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-gray-700">
        Surnom (facultatif)
        <input name="nickname" maxLength={80} placeholder="Le blanc, n° 2…" defaultValue={values?.nickname || ''} className={input} />
      </label>
      <label className="text-sm font-medium text-gray-700 sm:col-span-2">
        Notes internes (entretien, assurance…)
        <textarea name="notes" rows={2} maxLength={5000} defaultValue={values?.notes || ''} className={input} />
      </label>
    </div>
  )
}

const fmt = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })

export default async function DriversPage({ searchParams }: Props) {
  const session = await auth()
  if (!session) redirect('/admin/login')
  const isSuperAdmin = (session.user as { role?: string })?.role === 'SUPER_ADMIN'
  const { ok, erreur, new: openNew, temporaire, modifier } = await searchParams

  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z')
  const [drivers, assignedTrips, report] = await Promise.all([
    prisma.driver.findMany({ orderBy: [{ active: 'desc' }, { isTemporary: 'asc' }, { name: 'asc' }] }),
    prisma.quoteRequest.findMany({
      where: { OR: [{ assignedDriverId: { not: null } }, { assignedVehicleId: { not: null } }], status: { in: ['CONFIRME', 'DEVIS_ENVOYE'] }, startDate: { not: null } },
      orderBy: { startDate: 'asc' },
      select: { id: true, reference: true, firstName: true, lastName: true, startDate: true, endDate: true, selectedDurationDays: true, assignedDriverId: true, assignedVehicleId: true, status: true },
    }),
    getCapacityReport(),
  ])
  const vehicleTypes = await prisma.vehicleType.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { code: true, name: true, capacity: true } })
  // Véhicules de la flotte : null si la migration 0024 n'est pas encore exécutée.
  let units: Awaited<ReturnType<typeof prisma.fleetVehicle.findMany>> | null = null
  try {
    units = await prisma.fleetVehicle.findMany({ orderBy: [{ active: 'desc' }, { vehicleTypeCode: 'asc' }, { registration: 'asc' }] })
  } catch (error) {
    console.error('[chauffeurs] Flotte indisponible (migration 0024 ?) :', error)
  }
  const typeName = new Map(vehicleTypes.map((t) => [t.code, t.name]))
  const driverById = new Map(drivers.map((d) => [d.id, d]))
  const unitTrips = (unitId: string) =>
    assignedTrips
      .filter((t) => t.assignedVehicleId === unitId && t.status === 'CONFIRME')
      .map((t) => ({ ...t, end: tripEnd(t.startDate as Date, t.endDate, t.selectedDurationDays) }))
      .filter((t) => t.end >= today)

  const upcomingFor = (driverId: string) =>
    assignedTrips
      .filter((t) => t.assignedDriverId === driverId)
      .map((t) => ({ ...t, end: tripEnd(t.startDate as Date, t.endDate, t.selectedDurationDays) }))
      .filter((t) => t.end >= today)

  const conflictRefs = new Map(report.driverConflicts.map((c) => [c.driverId, c.references]))

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Chauffeurs et véhicules</h1>
          <p className="mt-1 text-sm text-gray-500">
            Équipe permanente, renforts temporaires et véhicules de la flotte (immatriculation, chauffeur titulaire). Chaque chauffeur actif compte pour un véhicule disponible dans le planning.
          </p>
        </div>
        <Link href="/admin/planning" className="text-sm font-medium text-blue-600 hover:underline">Voir le planning →</Link>
      </div>

      {ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">{ok}</p>}
      {erreur && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{erreur}</p>}

      {report.shortages.length > 0 && (
        <div role="alert" className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-950">
          <p className="font-semibold">Renfort nécessaire : des voyages confirmés se chevauchent.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {report.shortages.map((s) => (
              <li key={s.start.toISOString()}>
                {fmt(s.start)} → {fmt(s.end)} : {s.required} véhicule(s) nécessaires, {s.capacity} disponible(s) —{' '}
                <strong>ajoutez {s.missing} chauffeur(s)/véhicule(s)</strong> ({s.trips.map((t) => t.reference).join(', ')}).
              </li>
            ))}
          </ul>
        </div>
      )}

      <section id="vehicules" className="scroll-mt-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Véhicules de la flotte {units ? <span className="font-normal text-gray-500">({units.filter((u) => u.active).length} actif(s))</span> : null}</h2>
          <p className="text-xs text-gray-500">Le nombre de véhicules par modèle (Prix et véhicules) se met à jour tout seul.</p>
        </div>
        {units === null ? (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Exécutez d’abord le script <code>0024_fleet_vehicles_phpmyadmin.sql</code> dans phpMyAdmin pour enregistrer les véhicules.</p>
        ) : (
          <>
            {units.length === 0 && (
              <p className="mt-3 rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-600">
                Aucun véhicule enregistré. Ajoutez chaque véhicule avec son immatriculation et son chauffeur titulaire : dans une demande, choisir le véhicule affectera aussi son chauffeur.
              </p>
            )}
            {units.length > 0 && (
              <ul className="mt-3 divide-y divide-gray-100 rounded-lg border border-gray-100">
                {units.map((u) => {
                  const titular = u.defaultDriverId ? driverById.get(u.defaultDriverId) : null
                  const trips = unitTrips(u.id)
                  return (
                    <li key={u.id} id={`vehicule-${u.id}`} className={`scroll-mt-6 p-3 text-sm target:bg-orange-50 ${u.active ? '' : 'opacity-60'}`}>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">
                            🚙 {typeName.get(u.vehicleTypeCode) || u.vehicleTypeCode} · <span className="font-mono">{u.registration}</span>
                            {u.nickname && <span className="font-normal text-gray-600"> ({u.nickname})</span>}
                            {!u.active && <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">Inactif</span>}
                          </p>
                          <p className={titular ? 'text-gray-600' : 'text-orange-700'}>
                            {titular ? `Titulaire : ${titular.name}${titular.active ? '' : ' (inactif)'}` : 'Sans chauffeur titulaire'}
                          </p>
                          <p className="text-xs text-gray-500">
                            {trips.length
                              ? <>Prochains voyages : {trips.slice(0, 3).map((t, i) => <span key={t.id}>{i > 0 && ', '}<Link href={`/admin/demandes/${t.id}`} className="text-blue-700 hover:underline">{fmt(t.startDate as Date)} ({t.firstName} {t.lastName})</Link></span>)}{trips.length > 3 && ` +${trips.length - 3}`}</>
                              : 'Aucun voyage à venir.'}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <form action={toggleFleetVehicle}>
                            <input type="hidden" name="id" value={u.id} />
                            <button className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">{u.active ? 'Désactiver' : 'Réactiver'}</button>
                          </form>
                          {isSuperAdmin && (
                            <form action={deleteFleetVehicle}>
                              <input type="hidden" name="id" value={u.id} />
                              <button className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">Supprimer</button>
                            </form>
                          )}
                        </div>
                      </div>
                      <details className="mt-2" open={modifier === u.id}>
                        <summary className="cursor-pointer text-sm font-medium text-blue-700">Modifier</summary>
                        <form action={saveFleetVehicle} className="mt-3 space-y-3">
                          <FleetFields values={u} types={vehicleTypes} drivers={drivers} />
                          <FormSubmitButton label="Enregistrer" pendingLabel="Enregistrement…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
                        </form>
                      </details>
                    </li>
                  )
                })}
              </ul>
            )}
            <details className="mt-3 rounded-lg bg-gray-50 p-3" open={units.length === 0}>
              <summary className="cursor-pointer text-sm font-semibold text-gray-900">+ Ajouter un véhicule</summary>
              {vehicleTypes.length === 0 ? (
                <p className="mt-2 text-sm text-amber-800">Créez d’abord le modèle (places, prix par jour) dans Prix et véhicules.</p>
              ) : (
                <form action={saveFleetVehicle} className="mt-3 space-y-3">
                  <FleetFields types={vehicleTypes} drivers={drivers} />
                  <FormSubmitButton label="Ajouter le véhicule" pendingLabel="Ajout…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
                </form>
              )}
            </details>
          </>
        )}
      </section>

      <details open={openNew === '1' || drivers.length === 0} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-lg font-semibold text-gray-900">+ Ajouter un chauffeur</summary>
        <form action={saveDriver} className="mt-4 space-y-4">
          <DriverFields values={{ isTemporary: temporaire === '1' }} />
          <FormSubmitButton label="Ajouter le chauffeur" pendingLabel="Ajout…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
        </form>
      </details>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Chauffeurs actifs</p>
          <p className="text-2xl font-bold text-gray-900">{report.activeDrivers}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Dont renforts temporaires</p>
          <p className="text-2xl font-bold text-gray-900">{drivers.filter((d) => d.active && d.isTemporary).length}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:p-4">
          <p className="text-xs leading-tight text-gray-500 sm:text-sm">Voyages à venir affectés</p>
          <p className="text-2xl font-bold text-gray-900">{drivers.reduce((n, d) => n + upcomingFor(d.id).length, 0)}</p>
        </div>
      </div>

      {drivers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-500">
          Aucun chauffeur enregistré. Tant que la liste est vide, le planning compte un seul véhicule disponible.
        </p>
      ) : (
        <ul className="space-y-3">
          {drivers.map((driver) => {
            const upcoming = upcomingFor(driver.id)
            const conflicts = conflictRefs.get(driver.id)
            return (
              <li key={driver.id} id={`chauffeur-${driver.id}`} className={`scroll-mt-6 rounded-xl border bg-white p-5 shadow-sm target:border-orange-400 target:ring-4 target:ring-orange-200 ${driver.active ? 'border-gray-200' : 'border-gray-200 opacity-60'}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="text-sm">
                    <p className="text-base font-semibold text-gray-900">
                      {driver.name}{' '}
                      {driver.isTemporary && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Renfort</span>}
                      {!driver.active && <span className="ml-1 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">Inactif</span>}
                    </p>
                    <p className="text-gray-600">
                      {[driver.phone, driver.email, driver.languages].filter(Boolean).join(' · ') || '—'}
                    </p>
                    {units && units.some((u) => u.active && u.defaultDriverId === driver.id) ? (
                      <p className="text-gray-600">
                        Titulaire de : {units.filter((u) => u.active && u.defaultDriverId === driver.id).map((u) => `${typeName.get(u.vehicleTypeCode) || u.vehicleTypeCode} · ${u.registration}`).join(', ')}
                      </p>
                    ) : driver.vehicleLabel ? (
                      <p className="text-gray-600">
                        Véhicule : {driver.vehicleLabel}{driver.vehicleSeats ? ` (${driver.vehicleSeats} places)` : ''}
                      </p>
                    ) : (
                      <p className="text-orange-700">
                        Véhicule non précisé{driver.vehicleSeats ? ` (${driver.vehicleSeats} places)` : ''}
                        <AssignShortcut href={`/admin/chauffeurs?modifier=${driver.id}#chauffeur-${driver.id}`} kind="vehicle" label="Préciser le véhicule" />
                      </p>
                    )}
                    {upcoming.length > 0 ? (
                      <p className="mt-1 text-gray-700">
                        Prochains voyages :{' '}
                        {upcoming.slice(0, 3).map((t, i) => (
                          <span key={t.id}>
                            {i > 0 && ', '}
                            <Link href={`/admin/demandes/${t.id}`} className="text-blue-700 hover:underline">
                              {fmt(t.startDate as Date)} ({t.firstName} {t.lastName})
                            </Link>
                          </span>
                        ))}
                        {upcoming.length > 3 && ` +${upcoming.length - 3}`}
                      </p>
                    ) : (
                      <p className="mt-1 text-gray-500">Aucun voyage à venir affecté.</p>
                    )}
                    {conflicts && (
                      <p className="mt-1 font-semibold text-red-700">Double affectation sur des dates qui se chevauchent : {conflicts.join(', ')}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <form action={toggleDriver}>
                      <input type="hidden" name="id" value={driver.id} />
                      <button className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                        {driver.active ? 'Désactiver' : 'Réactiver'}
                      </button>
                    </form>
                    {isSuperAdmin && (
                      <form action={deleteDriver}>
                        <input type="hidden" name="id" value={driver.id} />
                        <button className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50">
                          Supprimer
                        </button>
                      </form>
                    )}
                  </div>
                </div>
                <details className="mt-3" open={modifier === driver.id}>
                  <summary className="cursor-pointer text-sm font-medium text-blue-700">Modifier</summary>
                  <form action={saveDriver} className="mt-3 space-y-3">
                    <DriverFields values={driver} />
                    <FormSubmitButton label="Enregistrer" pendingLabel="Enregistrement…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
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
