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
  const showSpecialPrice = formData.get('showSpecialPrice') === 'on'
  // Tarifs promotionnels par jour : champs « rate:<codeVéhicule> » (vide = pourcentage)
  const specialRates: Record<string, number> = {}
  for (const [key, raw] of formData.entries()) {
    if (!key.startsWith('rate:')) continue
    const code = key.slice(5)
    const text = String(raw).trim()
    if (!text) continue
    const value = Number(text)
    if (!/^[a-z0-9_-]{1,120}$/i.test(code) || !Number.isInteger(value) || value <= 0 || value > 100000) back(`Tarif promotionnel invalide pour ${code}.`, true)
    specialRates[code] = value
  }
  const ratesJson = Object.keys(specialRates).length ? JSON.stringify(specialRates) : null
  let partial = false
  try {
    await prisma.promotionRate.upsert({
      where: { promotionId },
      create: { promotionId, percent, active, specialRates: ratesJson, showSpecialPrice, updatedBy: user?.email || null },
      update: { percent, active, specialRates: ratesJson, showSpecialPrice, updatedBy: user?.email || null },
    })
  } catch {
    // Colonnes de la migration 0018 absentes : on enregistre au moins pourcentage et activation.
    try {
      await prisma.$executeRawUnsafe(
        'INSERT INTO `PromotionRate` (`promotionId`, `percent`, `active`, `updatedBy`, `updatedAt`) VALUES (?, ?, ?, ?, NOW(3)) ON DUPLICATE KEY UPDATE `percent` = VALUES(`percent`), `active` = VALUES(`active`), `updatedBy` = VALUES(`updatedBy`), `updatedAt` = NOW(3)',
        promotionId, percent, active, user?.email || null,
      )
      partial = true
    } catch {
      back('Réglage indisponible : exécutez d’abord le script 0017_promotion_rates_phpmyadmin.sql.', true)
    }
  }
  if (partial && (ratesJson || showSpecialPrice)) {
    back('Pourcentage et activation enregistrés. Pour les tarifs par véhicule et « dès X € », exécutez le script 0018_promotion_special_rates_phpmyadmin.sql.', true)
  }
  for (const locale of ['fr', 'en', 'it']) {
    revalidatePath(`/${locale}`)
    revalidatePath(`/${locale}/promotions`)
    revalidatePath(`/${locale}/tour-ideas`)
  }
  revalidatePath('/admin/promotions')
  back(active ? `Promotion active à ${percent} %.` : 'Promotion enregistrée (désactivée).')
}
