import type { Prisma } from '@/generated/prisma/client'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma, WITH_TESTS } from '@/lib/prisma'

export const dynamic = 'force-dynamic'

/**
 * Recherche rapide de l'Admin (Ctrl+K) : référence, nom, e-mail ou téléphone.
 * Chaque mot doit se retrouver quelque part (« sofia bianchi » trouve Sofia Bianchi). Demandes de test comprises, signalées.
 */
export async function GET(request: Request) {
  const admin = await getCurrentAdmin()
  if (!admin || !isStaff(admin.role)) return Response.json({ results: [] }, { status: 401 })

  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 80)
  const words = q.split(/\s+/).filter((w) => w.length >= 2).slice(0, 4)
  if (!words.length) return Response.json({ results: [] })

  const where: Prisma.QuoteRequestWhereInput = {
    ...WITH_TESTS,
    AND: words.map((w) => {
      const digits = w.replace(/\D/g, '')
      return {
        OR: [
          { reference: { contains: w } },
          { firstName: { contains: w } },
          { lastName: { contains: w } },
          { email: { contains: w } },
          ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
          { phone: { contains: w } },
        ],
      }
    }),
  }
  const rows = await prisma.quoteRequest
    .findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, reference: true, firstName: true, lastName: true, email: true, phone: true, status: true, startDate: true, archivedAt: true, testAt: true },
    })
    .catch(() => [])
  return Response.json({
    results: rows.map((r) => ({
      id: r.id,
      reference: r.reference,
      name: `${r.firstName} ${r.lastName}`.trim(),
      contact: r.email || r.phone,
      status: r.status,
      startDate: r.startDate ? r.startDate.toISOString().slice(0, 10) : null,
      archived: Boolean(r.archivedAt),
      test: Boolean(r.testAt),
    })),
  })
}
