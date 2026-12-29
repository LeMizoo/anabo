'use client'

import { useEffect, useState } from 'react'
import { useCopy } from '@/lib/use-copy'
import type { TripView } from '@/lib/trip-companion-shared'
import { TripCompanion } from './TripCompanion'
import { TripPhases } from './TripPhases'

/** Voyages du compte connecté, demandés au serveur à chaque visite : jamais gardés dans la copie hors ligne de la page. */
export function MyTrips({ locale }: { locale: 'fr' | 'en' | 'it' }) {
  const copy = useCopy('tripCompanion')
  const [trips, setTrips] = useState<TripView[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    const load = () =>
      fetch(`/api/client/trips?locale=${locale}`, { cache: 'no-store' })
        .then(async (response) => {
          if (!response.ok) throw new Error(String(response.status))
          const data = (await response.json()) as { trips: TripView[] }
          if (active) {
            setTrips(data.trips)
            setFailed(false)
          }
        })
        .catch(() => active && setFailed(true))
    void load()
    // De retour en ligne (fréquent sur la route) : nouvel essai
    window.addEventListener('online', load)
    return () => {
      active = false
      window.removeEventListener('online', load)
    }
  }, [locale])

  if (!trips) {
    return failed
      ? <p role="status" className="rounded-2xl border border-ink/10 bg-white p-5 text-sm leading-6 text-ink/75">{copy.unavailable}</p>
      : <div role="status" aria-label={copy.loading} className="h-48 animate-pulse rounded-3xl bg-ink/5" />
  }
  if (trips.length === 0) return <TripPhases locale={locale} />
  return <div className="space-y-6">{trips.map((trip) => <TripCompanion key={trip.reference} trip={trip} locale={locale} />)}</div>
}

