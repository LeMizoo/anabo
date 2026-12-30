'use server'

import { AdminError } from '@/lib/admin-error'
import { answerOnPage, flash } from '@/lib/flash'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireStaff } from '@/lib/admin-access'
import { prisma, WITH_TESTS } from '@/lib/prisma'

async function requireSession() {
  return { user: await requireStaff() }
}

const text = (formData: FormData, key: string, max: number) => {
  const value = String(formData.get(key) || '').trim().slice(0, max)
  return value || null
}

const back = (message: string, isError = false) => answerOnPage('/admin/parc', message, isError)

function refresh() {
  revalidatePath('/admin/parc')
  revalidatePath('/admin/planning')
  revalidatePath('/admin/dashboard')
}

export async function saveDriver(formData: FormData) {
  await requireSession()
  const id = text(formData, 'id', 30)
  const name = text(formData, 'name', 150)
  if (!name) return back('Le nom du chauffeur est obligatoire.', true)

  const email = text(formData, 'email', 191)
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return back('E-mail invalide.', true)

  const seatsRaw = text(formData, 'vehicleSeats', 3)
  const vehicleSeats = seatsRaw ? Number(seatsRaw) : null
  if (vehicleSeats !== null && (!Number.isInteger(vehicleSeats) || vehicleSeats < 1 || vehicleSeats > 60)) {
    return back('Nombre de places invalide.', true)
  }

  const data = {
    name: name as string,
    phone: text(formData, 'phone', 40),
    email,
    languages: text(formData, 'languages', 191),
    licenseNumber: text(formData, 'licenseNumber', 80),
    vehicleLabel: text(formData, 'vehicleLabel', 150),
    vehicleSeats,
    isTemporary: formData.get('isTemporary') === 'on',
    notes: text(formData, 'notes', 5000),
  }

  if (id) await prisma.driver.update({ where: { id }, data })
  else await prisma.driver.create({ data })

  refresh()
  return back(id ? `Chauffeur « ${data.name} » mis à jour.` : `Chauffeur « ${data.name} » ajouté.`)
}

export async function toggleDriver(formData: FormData) {
  await requireSession()
  const id = text(formData, 'id', 30)
  if (!id) return back('Chauffeur introuvable.', true)
  const driver = await prisma.driver.findUnique({ where: { id: id as string } })
  if (!driver) return back('Chauffeur introuvable.', true)
  await prisma.driver.update({ where: { id: driver.id }, data: { active: !driver.active } })
  refresh()
  return back(`« ${driver.name} » ${driver.active ? 'désactivé' : 'réactivé'}.`)
}

export async function deleteDriver(formData: FormData) {
  const session = await requireSession()
  if ((session.user as { role?: string }).role !== 'SUPER_ADMIN') {
    return back('Seul un SUPER_ADMIN peut supprimer un chauffeur. Vous pouvez le désactiver.', true)
  }
  const id = text(formData, 'id', 30)
  if (!id) return back('Chauffeur introuvable.', true)
  const assigned = await prisma.quoteRequest.count({ where: { assignedDriverId: id, ...WITH_TESTS } })
  if (assigned > 0) {
    return back(`Ce chauffeur est affecté à ${assigned} voyage(s) : désactivez-le plutôt, pour garder l’historique.`, true)
  }
  await prisma.driver.delete({ where: { id: id as string } })
  refresh()
  return back('Chauffeur supprimé.')
}

/**
 * Affecte le véhicule et le chauffeur d'une demande depuis sa fiche (Admin et Super admin, à tout moment).
 * - fleetVehicleId (si présent) : véhicule de la flotte ; vide = aucun véhicule précis.
 * - driverId : '__auto__' = chauffeur titulaire du véhicule choisi ; vide = aucun ; sinon le chauffeur choisi (renfort…).
 * - Chauffeur seul (bouton rapide) : si la demande n'a pas encore de véhicule, son véhicule titulaire est pris.
 * - vehicleCode : modèle seul, quand la flotte n'est pas encore enregistrée.
 */
export async function assignDriver(formData: FormData) {
  await requireSession()
  const quoteId = text(formData, 'quoteId', 30)
  if (!quoteId) throw new AdminError('Demande introuvable.')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { assignedDriverId: true, assignedVehicleId: true } })
  if (!quote) throw new AdminError('Demande introuvable.')

  const data: { assignedDriverId?: string | null; assignedVehicleId?: string | null; vehicleCode?: string; vehicleLabel?: string } = {}
  const setUnit = async (unitId: string) => {
    const unit = await prisma.fleetVehicle.findUnique({ where: { id: unitId } })
    if (!unit) throw new AdminError('Véhicule introuvable.')
    const type = await prisma.vehicleType.findUnique({ where: { code: unit.vehicleTypeCode }, select: { code: true, name: true } })
    data.assignedVehicleId = unit.id
    if (type) {
      data.vehicleCode = type.code
      data.vehicleLabel = type.name
    }
    return unit
  }

  let unit: { id: string; defaultDriverId: string | null } | null = null
  const hasUnitField = formData.has('fleetVehicleId')
  if (hasUnitField) {
    const unitId = text(formData, 'fleetVehicleId', 30)
    if (unitId) unit = await setUnit(unitId)
    else data.assignedVehicleId = null
  }

  const rawDriver = text(formData, 'driverId', 30)
  if (rawDriver === '__auto__') {
    // Titulaire du véhicule quand on change de véhicule ; même véhicule ou aucun : on garde le chauffeur actuel (renfort compris).
    if (unit && (unit.id !== quote.assignedVehicleId || !quote.assignedDriverId)) data.assignedDriverId = unit.defaultDriverId ?? quote.assignedDriverId
  } else {
    if (rawDriver) {
      const driver = await prisma.driver.findUnique({ where: { id: rawDriver }, select: { id: true } })
      if (!driver) throw new AdminError('Chauffeur introuvable.')
    }
    data.assignedDriverId = rawDriver
    if (!hasUnitField && rawDriver && !quote.assignedVehicleId) {
      const own = await prisma.fleetVehicle.findFirst({ where: { defaultDriverId: rawDriver, active: true }, select: { id: true } })
      if (own) await setUnit(own.id)
    }
  }

  // Modèle seul (flotte pas encore enregistrée) : vide = on garde le modèle actuel.
  const vehicleCode = text(formData, 'vehicleCode', 120)
  if (vehicleCode && !data.assignedVehicleId) {
    const vehicle = await prisma.vehicleType.findUnique({ where: { code: vehicleCode }, select: { code: true, name: true } })
    if (!vehicle) throw new AdminError('Véhicule introuvable.')
    data.vehicleCode = vehicle.code
    data.vehicleLabel = vehicle.name
  }

  await prisma.quoteRequest.update({ where: { id: quoteId }, data })
  revalidatePath(`/admin/demandes/${quoteId}`)
  refresh()
  await flash('Affectation enregistrée')
  redirect(`/admin/demandes/${quoteId}`)
}

// ---------- Véhicules de la flotte ----------

/**
 * « Véhicules dans la flotte » (VehicleType.fleetCount) ne descend jamais sous le nombre de véhicules actifs enregistrés :
 * ajouter un véhicule au-delà du nombre prévu l'augmente.
 */
async function syncFleetCount(code: string) {
  const count = await prisma.fleetVehicle.count({ where: { vehicleTypeCode: code, active: true } })
  await prisma.vehicleType.updateMany({ where: { code, fleetCount: { lt: count } }, data: { fleetCount: count } })
  revalidatePath('/admin/parc')
}

/** La flotte se gère dans l'onglet Véhicules de Parc et chauffeurs (super admin). Faux : refusé, message affiché. */
async function isFleetManager() {
  const session = await requireSession()
  if ((session.user as { role?: string }).role === 'SUPER_ADMIN') return true
  await back('Seul un SUPER_ADMIN peut modifier les véhicules de la flotte.', true)
  return false
}

export async function saveFleetVehicle(formData: FormData) {
  if (!(await isFleetManager())) return
  const id = text(formData, 'id', 30)
  const vehicleTypeCode = text(formData, 'vehicleTypeCode', 120)
  const registration = text(formData, 'registration', 30)?.toUpperCase().replace(/\s+/g, ' ')
  if (!vehicleTypeCode) return back('Choisissez le modèle du véhicule.', true)
  if (!registration) return back('L’immatriculation est obligatoire.', true)
  const type = await prisma.vehicleType.findUnique({ where: { code: vehicleTypeCode as string }, select: { code: true } })
  if (!type) return back('Modèle introuvable : créez-le d’abord dans Parc et chauffeurs.', true)
  const defaultDriverId = text(formData, 'defaultDriverId', 30)
  if (defaultDriverId) {
    const driver = await prisma.driver.findUnique({ where: { id: defaultDriverId }, select: { id: true } })
    if (!driver) return back('Chauffeur titulaire introuvable.', true)
  }
  const duplicate = await prisma.fleetVehicle.findFirst({ where: { registration: registration as string, ...(id ? { NOT: { id } } : {}) }, select: { id: true } })
  if (duplicate) return back(`L’immatriculation « ${registration} » existe déjà.`, true)

  const data = {
    vehicleTypeCode: type.code,
    registration: registration as string,
    nickname: text(formData, 'nickname', 80),
    defaultDriverId,
    notes: text(formData, 'notes', 5000),
  }
  let previousCode: string | null = null
  if (id) {
    const before = await prisma.fleetVehicle.findUnique({ where: { id }, select: { vehicleTypeCode: true } })
    if (!before) return back('Véhicule introuvable.', true)
    previousCode = before.vehicleTypeCode
    await prisma.fleetVehicle.update({ where: { id }, data })
  } else {
    await prisma.fleetVehicle.create({ data })
  }
  await syncFleetCount(type.code)
  if (previousCode && previousCode !== type.code) await syncFleetCount(previousCode)
  refresh()
  return back(id ? `Véhicule ${data.registration} mis à jour.` : `Véhicule ${data.registration} ajouté.`)
}

export async function toggleFleetVehicle(formData: FormData) {
  if (!(await isFleetManager())) return
  const id = text(formData, 'id', 30)
  const unit = id ? await prisma.fleetVehicle.findUnique({ where: { id } }) : null
  if (!unit) return back('Véhicule introuvable.', true)
  await prisma.fleetVehicle.update({ where: { id: unit.id }, data: { active: !unit.active } })
  await syncFleetCount(unit.vehicleTypeCode)
  refresh()
  return back(`Véhicule ${unit.registration} ${unit.active ? 'désactivé' : 'réactivé'}.`)
}

export async function deleteFleetVehicle(formData: FormData) {
  const session = await requireSession()
  if ((session.user as { role?: string }).role !== 'SUPER_ADMIN') return back('Seul un SUPER_ADMIN peut supprimer un véhicule. Vous pouvez le désactiver.', true)
  const id = text(formData, 'id', 30)
  const unit = id ? await prisma.fleetVehicle.findUnique({ where: { id } }) : null
  if (!unit) return back('Véhicule introuvable.', true)
  const used = await prisma.quoteRequest.count({ where: { assignedVehicleId: unit.id, ...WITH_TESTS } })
  if (used > 0) return back(`Ce véhicule est affecté à ${used} voyage(s) : désactivez-le plutôt, pour garder l’historique.`, true)
  await prisma.fleetVehicle.delete({ where: { id: unit.id } })
  await syncFleetCount(unit.vehicleTypeCode)
  refresh()
  return back(`Véhicule ${unit.registration} supprimé.`)
}
