'use server'

import { revalidatePath } from 'next/cache'
import { getCurrentAdmin } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'

export type ProtectionState = { error: string | null; enabled?: boolean }

/** Active ou désactive le blocage du clic droit sur le site public : réservé au SUPER_ADMIN. */
export async function toggleRightClickProtection(_prev: ProtectionState, formData: FormData): Promise<ProtectionState> {
  const user = await getCurrentAdmin()
  if (user?.role !== 'SUPER_ADMIN') return { error: 'Seul un SUPER_ADMIN peut modifier ce réglage.' }
  const enabled = formData.get('enabled') === 'true'
  try {
    await prisma.siteProtectionSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', disableRightClick: enabled, updatedBy: user.email || null },
      update: { disableRightClick: enabled, updatedBy: user.email || null },
    })
  } catch {
    return { error: 'Réglage indisponible : exécutez d’abord le script 0015_site_protection_phpmyadmin.sql.' }
  }
  revalidatePath('/admin/dashboard')
  return { error: null, enabled }
}
