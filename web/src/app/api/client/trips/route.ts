import { NextResponse } from 'next/server'
import { getCurrentCustomerAccount } from '@/lib/customer-account'
import { locales, type Locale } from '@/lib/i18n'
import { customerTrips } from '@/lib/trip-companion'

export const dynamic = 'force-dynamic'

/**
 * Voyages du voyageur connecté, pour My Way. Demandés à part (et non écrits dans la page) : la page My Way est gardée
 * sur l'appareil pour l'usage hors ligne, les informations personnelles du voyage ne doivent pas l'être.
 */
export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  const asked = new URL(request.url).searchParams.get('locale') as Locale
  const locale = locales.includes(asked) ? asked : 'fr'
  try {
    const account = await getCurrentCustomerAccount()
    if (!account) return NextResponse.json({ error: 'unauthorized' }, { status: 401, headers })
    return NextResponse.json({ trips: await customerTrips(account.email, locale) }, { headers })
  } catch (error) {
    console.error('[my-way] Voyages indisponibles :', error)
    return NextResponse.json({ error: 'unavailable' }, { status: 503, headers })
  }
}
