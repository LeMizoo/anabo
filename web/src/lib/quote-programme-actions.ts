'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { flash } from '@/lib/flash'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { circuitProgrammeDays, parseProgrammeDays, PROGRAMME_LIMITS, type ProgrammeDay } from '@/lib/quote-programme'

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? '').replace(/\r\n/g, '\n').trim().slice(0, max) || null

/** Jours du programme d'un circuit (Sanity), pour l'éditeur du programme personnalisé. */
export async function loadCircuitDaysAction(slug: string, lang: string): Promise<ProgrammeDay[]> {
  await requireStaff()
  return circuitProgrammeDays(slug, lang).catch(() => [])
}

/** Enregistre le programme personnalisé d'une demande (titre, mot d'introduction, jours, partage avec le client). */
export async function saveProgrammeAction(formData: FormData) {
  const user = await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId }, select: { id: true } })
  if (!quote) throw new Error('Demande introuvable.')
  const days = parseProgrammeDays(String(formData.get('days') || '[]'))
  const data = {
    title: clean(formData.get('title'), PROGRAMME_LIMITS.title),
    intro: clean(formData.get('intro'), PROGRAMME_LIMITS.intro),
    days: JSON.stringify(days),
    sharedWithClient: formData.get('shared') === 'on' && days.length > 0,
    updatedBy: user.name || user.email,
  }
  try {
    await prisma.quoteProgramme.upsert({ where: { quoteId }, create: { quoteId, ...data }, update: data })
  } catch (error) {
    console.error('[programme] Enregistrement impossible :', error)
    throw new Error('Programme non enregistré : la table QuoteProgramme manque (script 0028_quote_programme_phpmyadmin.sql à lancer dans phpMyAdmin).')
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  await flash(data.sharedWithClient ? 'Programme enregistré et visible par le client' : 'Programme enregistré')
  redirect(`/admin/demandes/${quoteId}#programme`)
}
