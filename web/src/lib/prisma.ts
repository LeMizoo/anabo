import { PrismaMariaDb } from '@prisma/adapter-mariadb'
import { PrismaClient } from '@/generated/prisma/client'

/**
 * Lectures de demandes de devis filtrées automatiquement : les demandes classées « Test » (testAt renseigné)
 * sont exclues de toutes les listes, de tous les compteurs, statistiques, comptabilité et relances.
 * Pour les voir, la requête nomme explicitement testAt dans son where :
 *   { testAt: { not: null } } (onglet Test) ou { ...WITH_TESTS } (toutes, tests compris).
 * findUnique (fiche par id ou référence) et les écritures ne sont pas filtrés.
 */
const FILTERED_READS = new Set(['findMany', 'findFirst', 'findFirstOrThrow', 'count', 'aggregate', 'groupBy'])

/** À ajouter dans un where pour inclure les demandes de test. */
export const WITH_TESTS = { testAt: undefined }

function createPrismaClient() {
  const databaseUrl = process.env.DATABASE_URL

  if (!databaseUrl) {
    throw new Error('La variable DATABASE_URL est absente.')
  }

  const adapter = new PrismaMariaDb(databaseUrl)

  return new PrismaClient({ adapter }).$extends({
    query: {
      quoteRequest: {
        async $allOperations({ operation, args, query }) {
          if (FILTERED_READS.has(operation)) {
            const a = args as { where?: Record<string, unknown> }
            if (!a.where || !('testAt' in a.where)) a.where = a.where ? { AND: [a.where, { testAt: null }] } : { testAt: null }
          }
          return query(args)
        },
      },
    },
  })
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>

const globalForPrisma = globalThis as unknown as {
  prisma?: ExtendedPrismaClient
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
