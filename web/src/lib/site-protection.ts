import { prisma } from '@/lib/prisma'

/** Clic droit bloqué sur le site public ? Faux si la table n'existe pas encore (migration 0015 non passée). */
export async function isRightClickDisabled(): Promise<boolean> {
  try {
    const row = await prisma.siteProtectionSettings.findUnique({ where: { id: 'default' }, select: { disableRightClick: true } })
    return row?.disableRightClick ?? false
  } catch {
    return false
  }
}
