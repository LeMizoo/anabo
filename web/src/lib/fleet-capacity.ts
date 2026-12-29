import { prisma } from '@/lib/prisma'

const DAY = 86_400_000

export type CapacityTrip = {
  id: string
  reference: string
  client: string
  start: Date
  end: Date
  vehicles: number
  assignedDriverId: string | null
}

export type Shortage = {
  start: Date
  end: Date
  required: number
  capacity: number
  missing: number
  trips: { id: string; reference: string; client: string }[]
}

export type DriverConflict = {
  driverId: string
  driverName: string
  references: string[]
}

export type CapacityReport = {
  capacity: number
  activeDrivers: number
  shortages: Shortage[]
  driverConflicts: DriverConflict[]
}

const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())

export function tripEnd(start: Date, end: Date | null, duration: number | null) {
  if (end && end >= start) return end
  if (duration && duration > 0) return new Date(start.getTime() + (duration - 1) * DAY)
  return start
}

/**
 * Jour par jour, compare les véhicules nécessaires aux voyages confirmés
 * avec la capacité (chauffeurs actifs ; 1 au minimum).
 * Regroupe les jours consécutifs en périodes de manque.
 */
export function computeShortages(trips: CapacityTrip[], capacity: number): Shortage[] {
  if (trips.length < 2 && trips.every((t) => t.vehicles <= capacity)) return []
  const first = Math.min(...trips.map((t) => utcDay(t.start)))
  const last = Math.max(...trips.map((t) => utcDay(t.end)))
  const shortages: Shortage[] = []
  let current: Shortage | null = null

  for (let day = first; day <= last && day - first < 800 * DAY; day += DAY) {
    const active = trips.filter((t) => utcDay(t.start) <= day && day <= utcDay(t.end))
    const required = active.reduce((sum, t) => sum + Math.max(1, t.vehicles), 0)
    if (required > capacity && active.length > 0) {
      const ids = active.map((t) => t.id).sort().join(',')
      if (current && current.trips.map((t) => t.id).sort().join(',') === ids && current.end.getTime() === day - DAY) {
        current.end = new Date(day)
        current.required = Math.max(current.required, required)
        current.missing = current.required - capacity
      } else {
        current = {
          start: new Date(day),
          end: new Date(day),
          required,
          capacity,
          missing: required - capacity,
          trips: active.map((t) => ({ id: t.id, reference: t.reference, client: t.client })),
        }
        shortages.push(current)
      }
    } else {
      current = null
    }
  }
  return shortages
}

/** Rapport complet pour les voyages confirmés à venir (ou en cours). */
export async function getCapacityReport(): Promise<CapacityReport> {
  const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z')
  const [quotes, drivers] = await Promise.all([
    prisma.quoteRequest.findMany({
      where: { status: 'CONFIRME', startDate: { not: null } },
      select: {
        id: true, reference: true, firstName: true, lastName: true, startDate: true, endDate: true,
        selectedDurationDays: true, vehicleCount: true, assignedDriverId: true,
      },
    }),
    prisma.driver.findMany({ where: { active: true }, select: { id: true, name: true } }),
  ])

  const trips: CapacityTrip[] = quotes
    .map((q) => {
      const start = q.startDate as Date
      return {
        id: q.id,
        reference: q.reference,
        client: `${q.firstName} ${q.lastName}`,
        start,
        end: tripEnd(start, q.endDate, q.selectedDurationDays),
        vehicles: q.vehicleCount || 1,
        assignedDriverId: q.assignedDriverId,
      }
    })
    .filter((t) => t.end >= today)

  const capacity = Math.max(1, drivers.length)
  const shortages = trips.length ? computeShortages(trips, capacity) : []

  // Un même chauffeur affecté à deux voyages qui se chevauchent.
  const driverConflicts: DriverConflict[] = []
  for (const driver of drivers) {
    const assigned = trips.filter((t) => t.assignedDriverId === driver.id)
    const refs = new Set<string>()
    for (let i = 0; i < assigned.length; i++) {
      for (let j = i + 1; j < assigned.length; j++) {
        if (assigned[i].start <= assigned[j].end && assigned[j].start <= assigned[i].end) {
          refs.add(assigned[i].reference)
          refs.add(assigned[j].reference)
        }
      }
    }
    if (refs.size) driverConflicts.push({ driverId: driver.id, driverName: driver.name, references: [...refs] })
  }

  return { capacity, activeDrivers: drivers.length, shortages, driverConflicts }
}

/** Le voyage indiqué fait-il partie d'une période de manque de véhicules/chauffeurs ? */
export async function shortageForTrip(quoteId: string) {
  const report = await getCapacityReport()
  return report.shortages.find((s) => s.trips.some((t) => t.id === quoteId)) || null
}

export type DriverAvailability = {
  id: string
  name: string
  phone: string | null
  vehicleLabel: string | null
  vehicleSeats: number | null
  isTemporary: boolean
  /** Voyages confirmés du chauffeur qui chevauchent la période (retour à vide compris) */
  busyWith: { id: string; reference: string; client: string; start: Date; end: Date }[]
  free: boolean
}

/** Jours de retour à vide enregistrés dans l'estimation de la demande (0 si inconnus). */
function returnDaysOf(estimateDetails: string | null) {
  if (!estimateDetails) return 0
  try {
    const days = JSON.parse(estimateDetails)?.emptyReturn?.returnDays
    return typeof days === 'number' && days > 0 ? Math.round(days) : 0
  } catch {
    return 0
  }
}

/**
 * Chauffeurs actifs libres ou occupés sur une période (voyages confirmés, retour à vide compris).
 * Tri : libres d'abord (équipe permanente avant les renforts), puis occupés.
 */
export async function driverAvailability(start: Date, end: Date, options: { excludeQuoteId?: string; extraDriverId?: string | null } = {}): Promise<DriverAvailability[]> {
  const from = utcDay(start)
  const to = Math.max(from, utcDay(end))
  const [drivers, quotes] = await Promise.all([
    prisma.driver.findMany({
      where: { OR: [{ active: true }, ...(options.extraDriverId ? [{ id: options.extraDriverId }] : [])] },
      select: { id: true, name: true, phone: true, vehicleLabel: true, vehicleSeats: true, isTemporary: true },
    }),
    prisma.quoteRequest.findMany({
      where: {
        status: 'CONFIRME',
        assignedDriverId: { not: null },
        startDate: { not: null, lte: new Date(to) },
        ...(options.excludeQuoteId ? { id: { not: options.excludeQuoteId } } : {}),
      },
      select: { id: true, reference: true, firstName: true, lastName: true, startDate: true, endDate: true, selectedDurationDays: true, assignedDriverId: true, estimateDetails: true },
    }),
  ])
  const busy = quotes
    .map((q) => {
      const s = q.startDate as Date
      const e = tripEnd(s, q.endDate, q.selectedDurationDays)
      const withReturn = new Date(utcDay(e) + returnDaysOf(q.estimateDetails) * DAY)
      return { id: q.id, reference: q.reference, client: `${q.firstName} ${q.lastName}`, driverId: q.assignedDriverId as string, start: s, end: withReturn }
    })
    .filter((t) => utcDay(t.end) >= from)

  return drivers
    .map((d) => {
      const busyWith = busy.filter((t) => t.driverId === d.id).map((t) => ({ id: t.id, reference: t.reference, client: t.client, start: t.start, end: t.end }))
      return { ...d, busyWith, free: busyWith.length === 0 }
    })
    .sort((a, b) => Number(b.free) - Number(a.free) || Number(a.isTemporary) - Number(b.isTemporary) || a.name.localeCompare(b.name))
}

/** Période d'une demande (dates actuelles du voyage, comme les autres voyages du planning), retour à vide compris. */
export function quotePeriod(q: {
  startDate: Date | null
  endDate: Date | null
  acceptedStartDate?: Date | null
  acceptedEndDate?: Date | null
  selectedDurationDays: number | null
  estimateDetails: string | null
}) {
  const start = q.startDate ?? q.acceptedStartDate
  if (!start) return null
  const end = tripEnd(start, q.endDate ?? q.acceptedEndDate ?? null, q.selectedDurationDays)
  return { start, end: new Date(utcDay(end) + returnDaysOf(q.estimateDetails) * DAY) }
}

export type VehicleAvailability = {
  id: string
  registration: string
  nickname: string | null
  typeCode: string
  typeName: string
  seats: number | null
  active: boolean
  defaultDriverId: string | null
  defaultDriverName: string | null
  /** Le chauffeur titulaire est lui-même libre sur la période */
  defaultDriverFree: boolean
  busyWith: { id: string; reference: string; client: string; start: Date; end: Date }[]
  free: boolean
}

/**
 * Véhicules actifs de la flotte libres ou occupés sur une période (voyages confirmés, retour à vide compris).
 * Tri : libres avec titulaire libre d'abord, puis libres, puis occupés.
 */
export async function vehicleAvailability(start: Date, end: Date, options: { excludeQuoteId?: string; extraVehicleId?: string | null } = {}): Promise<VehicleAvailability[]> {
  const from = utcDay(start)
  const to = Math.max(from, utcDay(end))
  const [units, types, drivers, quotes] = await Promise.all([
    prisma.fleetVehicle.findMany({ where: { OR: [{ active: true }, ...(options.extraVehicleId ? [{ id: options.extraVehicleId }] : [])] } }),
    prisma.vehicleType.findMany({ select: { code: true, name: true, capacity: true } }),
    prisma.driver.findMany({ select: { id: true, name: true } }),
    prisma.quoteRequest.findMany({
      where: {
        status: 'CONFIRME',
        startDate: { not: null, lte: new Date(to) },
        OR: [{ assignedVehicleId: { not: null } }, { assignedDriverId: { not: null } }],
        ...(options.excludeQuoteId ? { id: { not: options.excludeQuoteId } } : {}),
      },
      select: { id: true, reference: true, firstName: true, lastName: true, startDate: true, endDate: true, selectedDurationDays: true, assignedVehicleId: true, assignedDriverId: true, estimateDetails: true },
    }),
  ])
  const typeOf = new Map(types.map((t) => [t.code, t]))
  const driverName = new Map(drivers.map((d) => [d.id, d.name]))
  const trips = quotes
    .map((q) => {
      const s = q.startDate as Date
      const e = tripEnd(s, q.endDate, q.selectedDurationDays)
      return { id: q.id, reference: q.reference, client: `${q.firstName} ${q.lastName}`, vehicleId: q.assignedVehicleId, driverId: q.assignedDriverId, start: s, end: new Date(utcDay(e) + returnDaysOf(q.estimateDetails) * DAY) }
    })
    .filter((t) => utcDay(t.end) >= from)

  return units
    .map((u) => {
      const type = typeOf.get(u.vehicleTypeCode)
      const busyWith = trips.filter((t) => t.vehicleId === u.id).map((t) => ({ id: t.id, reference: t.reference, client: t.client, start: t.start, end: t.end }))
      const defaultDriverFree = !!u.defaultDriverId && !trips.some((t) => t.driverId === u.defaultDriverId)
      return {
        id: u.id,
        registration: u.registration,
        nickname: u.nickname,
        typeCode: u.vehicleTypeCode,
        typeName: type?.name || u.vehicleTypeCode,
        seats: type?.capacity ?? null,
        active: u.active,
        defaultDriverId: u.defaultDriverId,
        defaultDriverName: u.defaultDriverId ? driverName.get(u.defaultDriverId) || null : null,
        defaultDriverFree,
        busyWith,
        free: busyWith.length === 0,
      }
    })
    .sort((a, b) => Number(b.free) - Number(a.free) || Number(b.defaultDriverFree) - Number(a.defaultDriverFree) || a.typeName.localeCompare(b.typeName) || a.registration.localeCompare(b.registration))
}

/** Libellé court d'un véhicule de la flotte : « Toyota Prado (4x4) · 1234 TBA (« Le blanc ») ». */
export function fleetLabel(v: { typeName: string; registration: string; nickname: string | null }) {
  return `${v.typeName} · ${v.registration}${v.nickname ? ` (${v.nickname})` : ''}`
}
