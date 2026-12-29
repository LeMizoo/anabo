import { NextResponse, type NextRequest } from 'next/server'
import { suggestCircuits } from '@/lib/circuit-suggestion'

export const dynamic = 'force-dynamic'

/**
 * Circuits proches des envies (« Trouve-moi un circuit »). Route plutôt qu'action serveur : Next exécute les actions
 * d'une page une par une, la suggestion attendrait derrière le calcul du prix. Aucune donnée personnelle.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const circuits = await suggestCircuits({
    interests: (q.get('envies') || '').slice(0, 200).split(','),
    budget: q.get('budget') || undefined,
    travellers: Number(q.get('voyageurs')) || 1,
  })
  return NextResponse.json({ circuits })
}
