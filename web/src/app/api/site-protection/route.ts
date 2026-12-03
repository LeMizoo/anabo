import { NextResponse } from 'next/server'
import { isRightClickDisabled } from '@/lib/site-protection'

export const dynamic = 'force-dynamic'

/** Réglage public lu par le site (aucune donnée sensible). Mis en cache 60 s par le navigateur et le CDN. */
export async function GET() {
  return NextResponse.json(
    { disableRightClick: await isRightClickDisabled() },
    { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' } },
  )
}
