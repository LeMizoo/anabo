'use server'
import { AdminError } from '@/lib/admin-error'
import { answerOnPage, backTo, flash, formAction, plural } from '@/lib/flash'

import { isDeparturePast } from '@/lib/quote-expiry'
import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { revalidatePath } from 'next/cache'
import { Prisma } from '@/generated/prisma/client'
import {
  QuoteStatus,
  RoadCondition,
  TravelSeason,
} from '@/generated/prisma/enums'
import { prisma } from '@/lib/prisma'
import { auth } from '@/lib/auth'
import { requireAdminUser, requireStaff, requireSuperAdmin as requireSuperAdminAccess } from '@/lib/admin-access'
import { sendQuoteStatusEmail, sendNewUserEmail, sendDepositReceivedEmail } from '@/lib/email'
import { signQuoteToken } from '@/lib/quote-token'
import { quoteDraftFor } from '@/lib/quote-prep'
import { notifyIfShortage } from '@/lib/capacity-alerts'
import { getPaymentSettings } from '@/lib/payment-settings'
import { parseVehicleEstimateSnapshot, type FuelEstimateSnapshot } from '@/lib/trip-pricing'
import { archiveRuleWhere, isArchiveRule } from '@/lib/quote-archive'
import { isDryMonth } from '@/lib/season'

const MAX_TEXT = 20000
const ROLES = ['ADMIN', 'SUPER_ADMIN', 'CHAUFFEUR'] as const

type Role = (typeof ROLES)[number]

// Compte relu en base à chaque action : rôle et activation toujours à jour.
// Un compte Chauffeur ne peut appeler aucune de ces actions.
async function requireSession() {
  return { user: await requireStaff() }
}

async function requireSuperAdmin() {
  return { user: await requireSuperAdminAccess() }
}

type QuoteRow = NonNullable<Awaited<ReturnType<typeof prisma.quoteRequest.findUnique>>>

/**
 * E-mail « devis prêt » (devis PDF et programme partagé joints) ou « voyage confirmé ».
 * Lève une erreur si l'e-mail ne part pas ; un PDF en échec n'empêche pas l'envoi.
 */
async function mailQuoteStatus(quote: QuoteRow, status: 'DEVIS_ENVOYE' | 'CONFIRME') {
  // Montant validé mais aucun texte rédigé : le texte automatique est enregistré, sinon le client ouvrirait un devis vide
  if (status === 'DEVIS_ENVOYE' && !quote.quoteDetails?.trim() && quote.quoteTotalAmount !== null) {
    quote = await prisma.quoteRequest.update({ where: { id: quote.id }, data: { quoteDetails: await quoteDraftFor(quote) } })
  }
  const token =
    status === 'DEVIS_ENVOYE'
      ? signQuoteToken(quote.id)
      : undefined
  let fuelEstimate: FuelEstimateSnapshot | null = null
  if (typeof quote.estimateDetails === 'string') {
    try {
      fuelEstimate = parseVehicleEstimateSnapshot(
        JSON.parse(quote.estimateDetails),
      )?.fuelEstimate ?? null
    } catch (error) {
      console.error('[admin] Impossible de lire l’estimation carburant du devis :', error)
    }
  }

  // Devis envoyé : le devis PDF est joint à l'e-mail, avec le programme personnalisé s'il est partagé
  // (l'e-mail part même si un PDF échoue)
  let attachments: { filename: string; content: Buffer }[] | undefined
  if (status === 'DEVIS_ENVOYE') {
    try {
      const { buildQuotePdf, loadQuoteDocumentContext, pdfFileName } = await import('@/lib/pdf/quote-documents')
      const ctx = await loadQuoteDocumentContext(quote.id)
      if (ctx) {
        attachments = [{ filename: pdfFileName('devis', ctx), content: await buildQuotePdf(ctx) }]
        try {
          const { loadQuoteProgramme } = await import('@/lib/quote-programme')
          const { programme } = await loadQuoteProgramme(quote.id)
          if (programme?.sharedWithClient && programme.days.length) {
            const { buildProgrammePdf, programmeFileName } = await import('@/lib/pdf/programme-sheet')
            attachments.push({ filename: programmeFileName(ctx), content: await buildProgrammePdf(ctx, programme) })
          }
        } catch (error) {
          console.error('[admin] Programme PDF impossible :', error)
        }
      }
    } catch (error) {
      console.error('[admin] Devis PDF impossible :', error)
    }
  }

  await sendQuoteStatusEmail(
    quote.email,
    quote.firstName,
    status,
    quote.reference,
    token,
    quote.locale,
    {
      settings: await getPaymentSettings(),
      total: quote.quoteTotalAmount,
      currency: quote.quoteCurrency,
      fuelEstimate,
    },
    attachments,
  )
}

/**
 * Renvoie au client son devis à jour (montant, dates, texte et PDF du moment), sans changer le statut.
 * La date d'envoi repart d'aujourd'hui : « à relancer » se compte depuis ce dernier envoi.
 */
export async function resendQuoteEmail(quoteId: string): Promise<{ sent: boolean; error: string | null }> {
  await requireSession()
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) return { sent: false, error: 'Demande introuvable.' }
  if (quote.status !== 'DEVIS_ENVOYE') return { sent: false, error: 'Devis non renvoyé : le statut de la demande a déjà changé.' }
  if (!quote.email) return { sent: false, error: 'Ce client n’a pas d’e-mail : partagez-lui son lien de devis par WhatsApp.' }
  try {
    await mailQuoteStatus(quote, 'DEVIS_ENVOYE')
  } catch (error) {
    console.error('[admin] Renvoi du devis impossible :', error)
    return { sent: false, error: 'L’e-mail n’a pas pu partir : réessayez ou partagez le lien par WhatsApp.' }
  }
  await prisma.quoteRequest.updateMany({ where: { id: quoteId, status: 'DEVIS_ENVOYE' }, data: { quoteSentAt: new Date() } })
  revalidatePath('/admin/demandes')
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/dashboard')
  return { sent: true, error: null }
}

export async function updateQuoteStatus(
  quoteId: string,
  newStatus: QuoteStatus,
  adminNotes?: string,
) {
  await requireSession()

  if (!Object.values(QuoteStatus).includes(newStatus)) {
    throw new AdminError('Statut invalide')
  }

  const existingQuote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { status: true, startDate: true },
  })

  if (!existingQuote) {
    throw new AdminError('Demande introuvable')
  }

  // Règle « date de départ dépassée » : sinon la demande serait aussitôt reclassée « Perdu ».
  if (
    (newStatus === 'NOUVEAU' || newStatus === 'CONTACTE' || newStatus === 'DEVIS_ENVOYE') &&
    existingQuote.status !== newStatus &&
    isDeparturePast(existingQuote.startDate)
  ) {
    return {
      success: false,
      emailSent: false,
      emailError: 'La date de départ est dépassée : changez d’abord les dates du voyage (rubrique 06), puis le statut.',
      statusChanged: false,
    }
  }

  const now = new Date()
  const dateData: Prisma.QuoteRequestUpdateInput = {}

  // Statut identique : les dates d'origine (devis envoyé, confirmation…) sont conservées
  switch (existingQuote.status === newStatus ? null : newStatus) {
    case 'CONTACTE':
      dateData.contactedAt = now
      break
    case 'DEVIS_ENVOYE':
      dateData.quoteSentAt = now
      break
    case 'CONFIRME':
      dateData.confirmedAt = now
      break
    case 'PERDU':
      dateData.lostAt = now
      break
  }

  const updatedQuote = await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: {
      status: newStatus,
      ...(adminNotes !== undefined
        ? { adminNotes: adminNotes.slice(0, MAX_TEXT) || null }
        : {}),
      ...dateData,
    },
  })

  const statusHasChanged = existingQuote.status !== newStatus
  let emailSent = false
  let emailError: string | null = null

  // Dossier saisi sans e-mail (client WhatsApp ou téléphone) : rien à envoyer, le lien se partage à la main.
  if (statusHasChanged && (newStatus === 'DEVIS_ENVOYE' || newStatus === 'CONFIRME') && !updatedQuote.email) {
    emailError = 'Statut mis à jour. Ce client n’a pas d’e-mail : partagez-lui son lien de devis par WhatsApp.'
  } else if (
    statusHasChanged &&
    (newStatus === 'DEVIS_ENVOYE' || newStatus === 'CONFIRME')
  ) {
    try {
      await mailQuoteStatus(updatedQuote, newStatus)

      emailSent = true
    } catch (error) {
      console.error('Erreur e-mail :', error)

      emailError =
        "Le statut est mis à jour, mais l'e-mail n'a pas pu être envoyé."
    }
  }

  revalidatePath('/admin/demandes')
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin/planning')

  // Voyage confirmé : prévenir si des voyages se chevauchent (renfort nécessaire).
  if (newStatus === 'CONFIRME') await notifyIfShortage(quoteId)

  return {
    success: true,
    emailSent,
    emailError,
    statusChanged: statusHasChanged,
  }
}

export async function saveQuoteDetails(
  quoteId: string,
  quoteDetails: string,
  adminNotes?: string,
) {
  await requireSession()

  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: {
      quoteDetails: quoteDetails.slice(0, MAX_TEXT) || null,
      ...(adminNotes !== undefined
        ? { adminNotes: adminNotes.slice(0, MAX_TEXT) || null }
        : {}),
    },
  })

  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')

  return { success: true }
}

/** Notes privées de l'équipe (formulaire séparé du texte du devis). */
export async function saveAdminNotes(quoteId: string, adminNotes: string) {
  await requireSession()
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: { adminNotes: adminNotes.slice(0, MAX_TEXT) || null },
  })
  revalidatePath(`/admin/demandes/${quoteId}`)
  return { success: true }
}

/**
 * Enregistre la préparation du voyage.
 *
 * La saison est déterminée automatiquement depuis la date de départ :
 * - Avril à octobre : DRY
 * - Novembre à mars : RAINY
 *
 * La durée indicative dépend du circuit, de la saison et de l'état des routes.
 * La durée finale reste librement choisie par l’équipe.
 */
export async function saveTripPlanning(
  quoteId: string,
  roadCondition: RoadCondition,
  selectedDurationDays: number,
) {
  await requireSession()

  if (!quoteId.trim()) {
    throw new AdminError('Identifiant de demande invalide.')
  }

  if (!Object.values(RoadCondition).includes(roadCondition)) {
    throw new AdminError('État des routes invalide.')
  }

  if (
    !Number.isInteger(selectedDurationDays) ||
    selectedDurationDays < 1 ||
    selectedDurationDays > 365
  ) {
    throw new AdminError('La durée choisie doit être comprise entre 1 et 365 jours.')
  }

  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: {
      id: true,
      startDate: true,
      circuitSlug: true,
    },
  })

  if (!quote) {
    throw new AdminError('Demande introuvable.')
  }

  if (!quote.startDate) {
    throw new AdminError('La date de départ est nécessaire pour déterminer la saison.')
  }

  // Utilisation du mois UTC pour éviter les différences de fuseau
  // entre le serveur et le navigateur.
  const departureMonth = quote.startDate.getUTCMonth() + 1

  const tripSeason: TravelSeason =
    isDryMonth(departureMonth)
      ? 'DRY'
      : 'RAINY'

  let indicativeMinDays: number | null = null
  let indicativeMaxDays: number | null = null

  // Les circuits sur mesure n'ont pas de durée indicative configurée.
  if (quote.circuitSlug && quote.circuitSlug !== 'sur-mesure') {
    const duration = await prisma.circuitDuration.findUnique({
      where: {
        circuitSlug_season_roadCondition: {
          circuitSlug: quote.circuitSlug,
          season: tripSeason,
          roadCondition,
        },
      },
      select: {
        minDays: true,
        maxDays: true,
      },
    })

    if (duration) {
      indicativeMinDays = duration.minDays
      indicativeMaxDays = duration.maxDays
    }
  }

  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: {
      tripSeason,
      roadCondition,
      indicativeMinDays,
      indicativeMaxDays,
      selectedDurationDays,
    },
  })

  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')

  return {
    success: true,
    tripSeason,
    roadCondition,
    indicativeMinDays,
    indicativeMaxDays,
    selectedDurationDays,
  }
}

export async function createAdminUser(data: {
  name: string
  email: string
  role: string
  password?: string
  driverId?: string | null
}) {
  await requireSuperAdmin()

  const name = String(data.name || '').trim().slice(0, 150)
  const email = String(data.email || '').trim().toLowerCase().slice(0, 191)
  const role = data.role as Role

  if (!name) {
    throw new AdminError('Nom requis.')
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AdminError('E-mail invalide.')
  }

  if (!ROLES.includes(role)) {
    throw new AdminError('Rôle invalide.')
  }

  let tempPassword: string | undefined
  let password = data.password

  if (!password) {
    tempPassword = randomBytes(12).toString('base64url')
    password = tempPassword
  } else if (password.length < 10) {
    throw new AdminError('Mot de passe trop court (10 caractères minimum).')
  }

  const existing = await prisma.adminUser.findUnique({
    where: { email },
  })

  if (existing) {
    throw new AdminError('Un utilisateur avec cet e-mail existe déjà.')
  }

  const driverId = role === 'CHAUFFEUR' ? await validDriverId(data.driverId) : null

  await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      active: true,
      driverId,
    },
  })

  let emailSent = true
  try {
    await sendNewUserEmail(email, name, password, role)
  } catch (error) {
    console.error(
      "Erreur lors de l'envoi de l'email de création de compte:",
      error,
    )
    emailSent = false
  }

  revalidatePath('/admin/utilisateurs')

  return { success: true, tempPassword, emailSent }
}

export async function toggleAdminUserStatus(
  userId: string,
  active: boolean,
) {
  await requireSuperAdmin()

  const session = await auth()

  if (session?.user?.id === userId && !active) {
    throw new AdminError('Vous ne pouvez pas désactiver votre propre compte.')
  }

  if (!active) {
    const target = await prisma.adminUser.findUnique({ where: { id: userId }, select: { role: true, active: true } })
    if (target?.role === 'SUPER_ADMIN' && target.active && (await activeSuperAdmins()) <= 1) {
      throw new AdminError('Il doit rester au moins un super-administrateur actif.')
    }
  }

  await prisma.adminUser.update({
    where: { id: userId },
    data: { active },
  })

  revalidatePath('/admin/utilisateurs')

  return { success: true }
}

export async function resendAdminUserInvitation(userId: string) {
  await requireSuperAdmin()

  const user = await prisma.adminUser.findUnique({
    where: { id: userId },
  })

  if (!user) {
    throw new AdminError('Utilisateur introuvable.')
  }

  const tempPassword = randomBytes(12).toString('base64url')

  await prisma.adminUser.update({
    where: { id: userId },
    data: {
      passwordHash: await bcrypt.hash(tempPassword, 10),
      active: true,
    },
  })

  let emailSent = true
  try {
    await sendNewUserEmail(
      user.email,
      user.name,
      tempPassword,
      user.role,
    )
  } catch (error) {
    console.error("Erreur lors du renvoi de l'email:", error)
    // Le mot de passe est déjà changé : il est affiché à l'écran, sinon personne ne le connaîtrait
    emailSent = false
  }

  revalidatePath('/admin/utilisateurs')

  return { success: true, tempPassword, emailSent }
}

/** Fiche chauffeur existante (ou null) : un compte Chauffeur ne peut être relié qu'à une vraie fiche. */
async function validDriverId(value: unknown) {
  const id = typeof value === 'string' ? value.trim() : ''
  if (!id) return null
  const driver = await prisma.driver.findUnique({ where: { id }, select: { id: true } })
  if (!driver) throw new AdminError('Fiche chauffeur introuvable.')
  return driver.id
}

/** Nombre de SUPER_ADMIN actifs (on ne retire jamais le dernier). */
async function activeSuperAdmins() {
  return prisma.adminUser.count({ where: { role: 'SUPER_ADMIN', active: true } })
}

const backToUsers = (message: string, isError = false) => answerOnPage('/admin/utilisateurs', message, isError)

/** Modifie un compte : nom, e-mail, rôle, fiche chauffeur liée. */
export async function updateAdminUser(formData: FormData) {
  const me = (await requireSuperAdmin()).user
  const id = String(formData.get('id') || '')
  const name = String(formData.get('name') || '').trim().slice(0, 150)
  const email = String(formData.get('email') || '').trim().toLowerCase().slice(0, 191)
  const role = String(formData.get('role') || '') as Role

  const user = await prisma.adminUser.findUnique({ where: { id } })
  if (!user) return backToUsers('Utilisateur introuvable.', true)
  if (!name) return backToUsers('Nom requis.', true)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return backToUsers('E-mail invalide.', true)
  if (!ROLES.includes(role)) return backToUsers('Rôle invalide.', true)
  if (id === me.id && role !== 'SUPER_ADMIN') return backToUsers('Vous ne pouvez pas retirer vos propres droits de super-administrateur.', true)
  if (user.role === 'SUPER_ADMIN' && role !== 'SUPER_ADMIN' && user.active && (await activeSuperAdmins()) <= 1) {
    return backToUsers('Il doit rester au moins un super-administrateur actif.', true)
  }
  if (email !== user.email && (await prisma.adminUser.findUnique({ where: { email } }))) {
    return backToUsers('Un utilisateur avec cet e-mail existe déjà.', true)
  }

  let driverId: string | null = null
  try {
    driverId = role === 'CHAUFFEUR' ? await validDriverId(formData.get('driverId')) : null
  } catch (error) {
    return backToUsers(error instanceof Error ? error.message : 'Fiche chauffeur invalide.', true)
  }

  await prisma.adminUser.update({ where: { id }, data: { name, email, role, driverId } })
  revalidatePath('/admin/utilisateurs')
  return backToUsers(`Compte de ${name} mis à jour.`)
}

/** Supprime définitivement un compte (jamais le sien, jamais le dernier super-administrateur). */
export async function deleteAdminUser(formData: FormData) {
  const me = (await requireSuperAdmin()).user
  const id = String(formData.get('id') || '')
  if (id === me.id) return backToUsers('Vous ne pouvez pas supprimer votre propre compte.', true)

  const user = await prisma.adminUser.findUnique({ where: { id } })
  if (!user) return backToUsers('Utilisateur introuvable.', true)
  if (user.role === 'SUPER_ADMIN' && user.active && (await activeSuperAdmins()) <= 1) {
    return backToUsers('Impossible de supprimer le dernier super-administrateur actif.', true)
  }

  await prisma.$transaction([
    prisma.adminPushSubscription.deleteMany({ where: { adminUserId: id } }),
    prisma.adminUser.delete({ where: { id } }),
  ])
  revalidatePath('/admin/utilisateurs')
  return backToUsers(`Compte de ${user.name} supprimé.`)
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
) {
  // Compte relu en base : un compte désactivé ne change plus son mot de passe
  const me = await requireAdminUser()

  if (newPassword.length < 10) {
    throw new AdminError('Le nouveau mot de passe doit faire au moins 10 caractères.')
  }

  const user = await prisma.adminUser.findUnique({
    where: { id: me.id },
  })

  if (!user) {
    throw new AdminError('Utilisateur introuvable.')
  }

  const isValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  )

  if (!isValid) {
    throw new AdminError('Le mot de passe actuel est incorrect.')
  }

  await prisma.adminUser.update({
    where: { id: user.id },
    data: {
      passwordHash: await bcrypt.hash(newPassword, 10),
    },
  })

  return { success: true }
}

/**
 * Suppression définitive d'une demande (spam, doublon, test).
 * Réservée au SUPER_ADMIN ; la référence doit être retapée pour confirmer.
 */
export async function deleteQuote(quoteId: string, confirmation: string) {
  await requireSuperAdmin()

  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { reference: true },
  })

  if (!quote) {
    throw new AdminError('Demande introuvable.')
  }

  if (confirmation.trim().toUpperCase() !== quote.reference.toUpperCase()) {
    throw new AdminError('La référence saisie ne correspond pas.')
  }

  await prisma.quoteRequest.delete({ where: { id: quoteId } })

  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin/planning')

  return { success: true }
}


const CURRENCIES = ['EUR', 'MGA', 'USD'] as const

/** Montant total du devis (sert au calcul de l'acompte affiché au client). */
export const saveQuotePayment = formAction(async (formData: FormData) => {
  await requireSession()
  const quoteId = String(formData.get('quoteId') || '')
  const raw = String(formData.get('quoteTotalAmount') || '').replace(/\s/g, '')
  const currency = String(formData.get('quoteCurrency') || 'EUR').toUpperCase()
  if (!quoteId) throw new AdminError('Demande introuvable.')

  const amount = (key: string, label: string) => {
    const v = String(formData.get(key) || '').replace(/\s/g, '')
    if (!v) return null
    const n = Number(v)
    if (!Number.isSafeInteger(n) || n < 0 || n > 1_000_000_000) throw new AdminError(`${label} invalide.`)
    return n
  }
  // Ventilation (comptabilité) : si au moins une part est saisie, le total en est la somme.
  const vehicleAmount = amount('vehicleAmount', 'Montant de la location')
  const driverAmount = amount('driverAmount', 'Indemnité chauffeur')
  const fuelAmount = amount('fuelAmount', 'Carburant')
  const otherAmount = amount('otherAmount', 'Autres frais')
  const hasSplit = vehicleAmount !== null || driverAmount !== null || fuelAmount !== null || otherAmount !== null
  const total = hasSplit ? (vehicleAmount ?? 0) + (driverAmount ?? 0) + (fuelAmount ?? 0) + (otherAmount ?? 0) : raw ? Number(raw) : null
  if (total !== null && (!Number.isSafeInteger(total) || total < 0 || total > 1_000_000_000)) {
    throw new AdminError('Montant du devis invalide.')
  }
  if (!CURRENCIES.includes(currency as (typeof CURRENCIES)[number])) throw new AdminError('Devise invalide.')

  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: {
      quoteTotalAmount: total,
      quoteCurrency: total === null ? null : currency,
      vehicleAmount: hasSplit ? vehicleAmount ?? 0 : null,
      driverAmount: hasSplit ? driverAmount ?? 0 : null,
      fuelAmount: hasSplit ? fuelAmount ?? 0 : null,
      otherAmount: hasSplit ? otherAmount ?? 0 : null,
    },
  })
  revalidatePath('/admin/comptabilite')
  revalidatePath(`/admin/demandes/${quoteId}`)
  await flash('Montant du devis enregistré')
  return backTo(`/admin/demandes/${quoteId}`)
})

/** Marque l'indemnité comme reversée au chauffeur (ou annule ce marquage). SUPER_ADMIN. */
export async function toggleDriverPaid(formData: FormData) {
  await requireSuperAdmin()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { driverPaidAt: true } })
  if (!quote) throw new AdminError('Demande introuvable.')
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: { driverPaidAt: quote.driverPaidAt ? null : new Date() },
  })
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/comptabilite')
  revalidatePath('/admin/planning')
  await flash('Indemnité du chauffeur mise à jour')
  return backTo(safeReturnTo(formData.get('returnTo'), `/admin/demandes/${quoteId}`))
}

/** Marque le solde comme reçu (ou annule ce marquage). Retour vers la page d'origine. */
export async function toggleBalancePaid(formData: FormData) {
  await requireSession()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { balancePaidAt: true } })
  if (!quote) throw new AdminError('Demande introuvable.')
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: { balancePaidAt: quote.balancePaidAt ? null : new Date() },
  })
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/comptabilite')
  await flash('Solde mis à jour')
  return backTo(safeReturnTo(formData.get('returnTo'), `/admin/demandes/${quoteId}`))
}

/** Marque l'acompte comme reçu (ou annule ce marquage). */
export async function toggleDepositPaid(formData: FormData) {
  await requireSession()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({
    where: { id: quoteId },
    select: { depositPaidAt: true, email: true, firstName: true, reference: true, locale: true },
  })
  if (!quote) throw new AdminError('Demande introuvable.')
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: { depositPaidAt: quote.depositPaidAt ? null : new Date() },
  })
  // Acompte reçu : le client est prévenu que sa réservation est définitive.
  if (!quote.depositPaidAt && quote.email) {
    await sendDepositReceivedEmail(quote.email, quote.firstName, quote.reference, quote.locale).catch((error) =>
      console.error('[acompte] E-mail de confirmation impossible :', error),
    )
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/planning')
  await flash('Acompte mis à jour')
  return backTo(`/admin/demandes/${quoteId}`)
}


// ---------------------------------------------------------------------------
// Archivage des demandes (aucune suppression : désarchivage possible à tout moment)
// ---------------------------------------------------------------------------

/** Retour vers la liste en conservant les filtres (chemin interne uniquement). */
function safeReturnTo(value: FormDataEntryValue | null, fallback = '/admin/demandes') {
  const v = typeof value === 'string' ? value : ''
  return v.startsWith('/admin/') && !v.startsWith('//') ? v : fallback
}

function revalidateQuoteLists(ids: string[] = []) {
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin/planning')
  for (const id of ids) revalidatePath(`/admin/demandes/${id}`)
}

/**
 * Archive une ou plusieurs demandes (champ « ids », répétable) ou toutes celles
 * correspondant à une règle (champ « rule » : perdu, termine, sans-suite).
 */
export async function archiveQuotes(formData: FormData) {
  const session = await requireSession()
  const by = session.user?.email || session.user?.name || 'admin'
  const rule = formData.get('rule')
  const ids = formData
    .getAll('ids')
    .map(String)
    .filter((id) => /^[a-z0-9]{10,40}$/i.test(id))
    .slice(0, 500)

  let where: Prisma.QuoteRequestWhereInput | null = null
  if (isArchiveRule(rule)) where = archiveRuleWhere(rule)
  else if (ids.length) where = { id: { in: ids }, archivedAt: null }

  if (where) {
    await prisma.quoteRequest.updateMany({ where, data: { archivedAt: new Date(), archivedBy: by } })
  }
  revalidateQuoteLists(ids)
  await flash(ids.length ? plural(ids.length, 'demande archivée', 'demandes archivées') : 'Archivage effectué')
  return backTo(safeReturnTo(formData.get('returnTo')))
}

/** Désarchive une ou plusieurs demandes. */
export async function unarchiveQuotes(formData: FormData) {
  await requireSession()
  const ids = formData
    .getAll('ids')
    .map(String)
    .filter((id) => /^[a-z0-9]{10,40}$/i.test(id))
    .slice(0, 500)
  if (ids.length) {
    await prisma.quoteRequest.updateMany({ where: { id: { in: ids } }, data: { archivedAt: null, archivedBy: null } })
  }
  revalidateQuoteLists(ids)
  await flash(plural(ids.length, 'demande désarchivée', 'demandes désarchivées'))
  return backTo(safeReturnTo(formData.get('returnTo')))
}

/** Classe une ou plusieurs demandes en « Test » (essais conservés, exclus des listes, statistiques et relances). */
export async function markQuotesTest(formData: FormData) {
  await requireSession()
  const ids = formData
    .getAll('ids')
    .map(String)
    .filter((id) => /^[a-z0-9]{10,40}$/i.test(id))
    .slice(0, 500)
  if (ids.length) {
    await prisma.quoteRequest.updateMany({ where: { id: { in: ids }, testAt: null }, data: { testAt: new Date() } })
  }
  revalidateQuoteLists(ids)
  await flash(plural(ids.length, 'demande classée en test', 'demandes classées en test'))
  return backTo(safeReturnTo(formData.get('returnTo')))
}

/** Sort une ou plusieurs demandes du classement « Test » : elles redeviennent de vraies demandes. */
export async function unmarkQuotesTest(formData: FormData) {
  await requireSession()
  const ids = formData
    .getAll('ids')
    .map(String)
    .filter((id) => /^[a-z0-9]{10,40}$/i.test(id))
    .slice(0, 500)
  if (ids.length) {
    await prisma.quoteRequest.updateMany({ where: { id: { in: ids } }, data: { testAt: null } })
  }
  revalidateQuoteLists(ids)
  await flash(plural(ids.length, 'demande retirée des tests', 'demandes retirées des tests'))
  return backTo(safeReturnTo(formData.get('returnTo')))
}
