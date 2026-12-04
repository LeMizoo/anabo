'use server'

import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { isContactSource, isServiceType } from '@/lib/commercial'

export type CommercialState = { error: string | null; ok?: string }

/** Type de prestation et origine du contact d’une demande (équipe d’administration). */
export async function updateQuoteCommercialAction(_prev: CommercialState, formData: FormData): Promise<CommercialState> {
  try {
    await requireStaff()
  } catch {
    return { error: 'Action réservée à l’équipe d’administration.' }
  }
  const quoteId = String(formData.get('quoteId') || '')
  const serviceType = String(formData.get('serviceType') || '')
  const contactSource = String(formData.get('contactSource') || '')
  const sourceDetail = String(formData.get('sourceDetail') || '').trim().slice(0, 191) || null
  if (!quoteId) return { error: 'Demande introuvable.' }
  if (!isServiceType(serviceType)) return { error: 'Type de prestation invalide.' }
  if (!isContactSource(contactSource)) return { error: 'Origine du contact invalide.' }
  try {
    await prisma.quoteRequest.update({ where: { id: quoteId }, data: { serviceType, contactSource, sourceDetail } })
  } catch {
    return { error: 'Enregistrement impossible : exécutez d’abord le script 0019_quote_service_source_phpmyadmin.sql.' }
  }
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
  return { error: null, ok: 'Prestation et origine enregistrées.' }
}
