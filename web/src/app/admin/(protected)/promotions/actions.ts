'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getCurrentAdmin } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { PROMOTION_MAX_PERCENT, PROMOTION_MIN_PERCENT } from '@/lib/marketing'

function back(message: string, isError = false): never {
  redirect(`/admin/promotions?${isError ? 'erreur' : 'ok'}=${encodeURIComponent(message)}`)
}

/** Réduction et activation d’une promotion : réservé au SUPER_ADMIN, pourcentage limité à 10–20 %. */
export async function savePromotionRate(formData: FormData) {
  const user = await getCurrentAdmin()
  if (user?.role !== 'SUPER_ADMIN') back('Seul un SUPER_ADMIN peut régler les promotions.', true)
  const promotionId = String(formData.get('promotionId') || '').trim()
  if (!/^[A-Za-z0-9._-]{1,64}$/.test(promotionId)) back('Promotion invalide.', true)
  const percent = Number(formData.get('percent'))
  if (!Number.isInteger(percent) || percent < PROMOTION_MIN_PERCENT || percent > PROMOTION_MAX_PERCENT) {
    back(`La réduction doit être un nombre entier entre ${PROMOTION_MIN_PERCENT} et ${PROMOTION_MAX_PERCENT} %.`, true)
  }
  const active = formData.get('active') === 'on'
  try {
    await prisma.promotionRate.upsert({
      where: { promotionId },
      create: { promotionId, percent, active, updatedBy: user?.email || null },
      update: { percent, active, updatedBy: user?.email || null },
    })
  } catch {
    back('Réglage indisponible : exécutez d’abord le script 0017_promotion_rates_phpmyadmin.sql.', true)
  }
  for (const locale of ['fr', 'en', 'it']) {
    revalidatePath(`/${locale}`)
    revalidatePath(`/${locale}/promotions`)
    revalidatePath(`/${locale}/tour-ideas`)
  }
  revalidatePath('/admin/promotions')
  back(active ? `Promotion active à ${percent} %.` : 'Promotion enregistrée (désactivée).')
}
