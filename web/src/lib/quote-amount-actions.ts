'use server'

import { AdminError } from '@/lib/admin-error'
import { backTo, flash, formAction } from '@/lib/flash'
import { revalidatePath } from 'next/cache'
import { requireStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { calculateQuoteAmount } from '@/lib/quote-amount'

/**
 * Valide le montant calculé par la plateforme : recalculé côté serveur au moment du clic
 * (jamais repris du navigateur), puis enregistré comme montant total ventilé.
 */
export const validateCalculatedAmountAction = formAction(async (formData: FormData) => {
  await requireStaff()
  const quoteId = String(formData.get('quoteId') || '')
  const returnTo = String(formData.get('returnTo') || '')
  const quote = await prisma.quoteRequest.findUnique({ where: { id: quoteId } })
  if (!quote) throw new AdminError('Demande introuvable.')
  const calc = await calculateQuoteAmount(quote)
  if (!calc) throw new AdminError('Montant impossible à calculer : choisissez le véhicule et la durée.')
  await prisma.quoteRequest.update({
    where: { id: quoteId },
    data: { quoteTotalAmount: calc.total, quoteCurrency: calc.currency, vehicleAmount: calc.vehicle, driverAmount: calc.driver, fuelAmount: calc.fuel, otherAmount: 0 },
  })
  revalidatePath(`/admin/demandes/${quoteId}`)
  revalidatePath('/admin/demandes')
  revalidatePath('/admin/dashboard')
  revalidatePath('/admin/comptabilite')
  await flash('Montant validé')
  return backTo(returnTo.startsWith('/admin/') ? returnTo : `/admin/demandes/${quoteId}#montant`)
})
