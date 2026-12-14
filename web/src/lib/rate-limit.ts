import { prisma } from '@/lib/prisma'

/**
 * Limitation des tentatives (connexion Admin, recherche d'un devis), partagée entre tous les processus
 * du serveur et conservée au redémarrage : table RateLimit (migration 0025).
 * Tant que la table n'existe pas, repli sur un compteur en mémoire (comportement d'avant).
 */

const memory = new Map<string, { count: number; first: number }>()
let tableMissingLogged = false

function memoryEntry(key: string, windowMs: number) {
  const entry = memory.get(key)
  if (entry && Date.now() - entry.first > windowMs) {
    memory.delete(key)
    return undefined
  }
  return entry
}

function fallback(error: unknown) {
  if (!tableMissingLogged) {
    tableMissingLogged = true
    console.warn('[rate-limit] Table RateLimit indisponible (migration 0025 ?) : compteurs en mémoire.', error instanceof Error ? error.message : error)
  }
}

/** Nombre de tentatives en cours pour cette clé (sans en ajouter). */
export async function rateLimitCount(key: string, windowMs: number): Promise<number> {
  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      SELECT \`count\` FROM \`RateLimit\` WHERE \`key\` = ${key} AND \`windowStart\` > NOW(3) - INTERVAL ${Math.round(windowMs / 1000)} SECOND`
    return Number(rows[0]?.count ?? 0)
  } catch (error) {
    fallback(error)
    return memoryEntry(key, windowMs)?.count ?? 0
  }
}

/** Ajoute une tentative et renvoie le total dans la fenêtre (la fenêtre repart à zéro une fois expirée). */
export async function rateLimitHit(key: string, windowMs: number): Promise<number> {
  const seconds = Math.round(windowMs / 1000)
  try {
    // Les affectations sont évaluées dans l'ordre : `count` lit encore l'ancien `windowStart`.
    await prisma.$executeRaw`
      INSERT INTO \`RateLimit\` (\`key\`, \`count\`, \`windowStart\`, \`updatedAt\`) VALUES (${key}, 1, NOW(3), NOW(3))
      ON DUPLICATE KEY UPDATE
        \`count\` = IF(\`windowStart\` <= NOW(3) - INTERVAL ${seconds} SECOND, 1, \`count\` + 1),
        \`windowStart\` = IF(\`windowStart\` <= NOW(3) - INTERVAL ${seconds} SECOND, NOW(3), \`windowStart\`),
        \`updatedAt\` = NOW(3)`
    // Ménage occasionnel des anciennes lignes
    if (Math.random() < 0.02) await prisma.$executeRaw`DELETE FROM \`RateLimit\` WHERE \`updatedAt\` < NOW(3) - INTERVAL 1 DAY`.catch(() => 0)
    return rateLimitCount(key, windowMs)
  } catch (error) {
    fallback(error)
    const entry = memoryEntry(key, windowMs)
    if (!entry) {
      memory.set(key, { count: 1, first: Date.now() })
      return 1
    }
    entry.count += 1
    return entry.count
  }
}

/** Efface le compteur (connexion réussie). */
export async function rateLimitReset(key: string): Promise<void> {
  memory.delete(key)
  await prisma.$executeRaw`DELETE FROM \`RateLimit\` WHERE \`key\` = ${key}`.catch(() => 0)
}

/**
 * Adresse IP du visiteur. Le serveur web (Apache) ajoute l'adresse réelle À LA FIN de X-Forwarded-For :
 * les valeurs placées avant peuvent venir du visiteur lui-même (falsifiables), on prend donc la dernière.
 */
export function trustedClientIp(headers: Headers): string | null {
  const parts = (headers.get('x-forwarded-for') || '').split(',').map((p) => p.trim()).filter(Boolean)
  return parts[parts.length - 1] || headers.get('x-real-ip')?.trim() || null
}
