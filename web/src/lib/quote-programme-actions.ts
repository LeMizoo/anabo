'use server'

import { AdminError } from '@/lib/admin-error'
import { revalidatePath } from 'next/cache'
import { backTo, flash, formAction } from '@/lib/flash'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { circuitProgrammeDays, parseProgrammeDays, parseProgrammeStore, serializeProgrammeStore, PROGRAMME_LIMITS, type ProgrammeDay } from '@/lib/quote-programme'
import { CHECK_KEYS } from '@/lib/request-checklist'

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max) || null

/** Jours du programme d'un circuit (Sanity), pour l'éditeur du programme personnalisé. */
export async function loadCircuitDaysAction(slug: string, lang: string): Promise<ProgrammeDay[]> {
  await requireStaff()
  return circuitProgrammeDays(slug, lang).catch(() => [])
}

/** Enregistre le programme personnalisé d'une demande (titre, mot d'introduction, jours, partage avec le client). */
export const saveProgrammeAction = formAction(async (formData: FormData) => {
  const user = await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { id: true } })
  if (!quote) throw new AdminError('Demande introuvable.')
  const days = parseProgrammeDays(String(formData.get('days') || '[]'))
  // Garde la demande du client (jours demandés, cases cochées) enregistrée dans la même colonne
  const previous = await prisma.quoteProgramme.findUnique({ where: { quoteId }, select: { days: true } }).catch(() => null)
  const store = parseProgrammeStore(previous?.days)
  const data = {
    title: clean(formData.get('title'), PROGRAMME_LIMITS.title),
    intro: clean(formData.get('intro'), PROGRAMME_LIMITS.intro),
    days: serializeProgrammeStore({ ...store, days }),
    sharedWithClient: formData.get('shared') === 'on' && days.length > 0,
    updatedBy: user.name || user.email,
  }
  try {
    await prisma.quoteProgramme.upsert({ where: { quoteId }, create: { quoteId, ...data }, update: data })
  } catch (error) {
    console.error('[programme] Enregistrement impossible :', error)
    throw new AdminError('Programme non enregistré : la table QuoteProgramme manque (script 0028_quote_programme_phpmyadmin.sql à lancer dans phpMyAdmin).')
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  await flash(data.sharedWithClient ? 'Programme enregistré et visible par le client' : 'Programme enregistré')
  return backTo(`/admin/demandes/${quoteId}#programme`)
})

/** « Honorer la demande » : jours demandés par le client et points cochés par l'équipe (le programme est conservé). */
export const saveRequestChecksAction = formAction(async (formData: FormData) => {
  const user = await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { id: true } })
  if (!quote) throw new AdminError('Demande introuvable.')
  const n = Number(String(formData.get('requestedDays') || '').trim())
  const requestedDays = Number.isInteger(n) && n >= 1 && n <= 90 ? n : null
  const checks: Record<string, boolean> = {}
  for (const key of CHECK_KEYS) checks[key] = formData.get(`check_${key}`) === 'on'
  try {
    const previous = await prisma.quoteProgramme.findUnique({ where: { quoteId }, select: { days: true } })
    const store = parseProgrammeStore(previous?.days)
    const days = serializeProgrammeStore({ ...store, requestedDays, checks })
    await prisma.quoteProgramme.upsert({ where: { quoteId }, create: { quoteId, days, updatedBy: user.name || user.email }, update: { days, updatedBy: user.name || user.email } })
  } catch (error) {
    console.error('[programme] Demande du client non enregistrée :', error)
    throw new AdminError('Non enregistré : la table QuoteProgramme manque (script 0028_quote_programme_phpmyadmin.sql).')
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  await flash('Demande du client enregistrée')
  return backTo(`/admin/demandes/${quoteId}#honorer`)
})
