import { useEffect, useState } from 'react'

/**
 * Date du jour du voyageur (AAAA-MM-JJ), pour ne pas proposer de départ déjà passé.
 * Vide au premier affichage : la page est préparée par le serveur, qui n'a pas l'heure du voyageur.
 */
export function useToday(): string {
  const [today, setToday] = useState('')
  useEffect(() => {
    const d = new Date()
    setToday(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  }, [])
  return today
}
