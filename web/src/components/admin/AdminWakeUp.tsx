'use client'

import { startTransition, useEffect, useState } from 'react'

/**
 * Réveille l'écran de l'Admin après chaque réponse du serveur. React rate parfois le signal « c'est arrivé » : tout est reçu,
 * mais l'ancien écran reste affiché jusqu'au geste suivant (mesuré le 30/12/2026 : ouvrir une fiche depuis la liste, une fois
 * sur deux ; « Nouveau dossier », bloqué sur « Création… »). Un nouvel affichage le débloque aussitôt : on en demande
 * quelques-uns quand une réponse ou un script vient d'arriver. Rien ne tourne au repos.
 */
export function AdminWakeUp() {
  const [, redraw] = useState(0)

  useEffect(() => {
    let timers: number[] = []
    const wake = () => redraw((n) => n + 1)
    const observer = new PerformanceObserver((list) => {
      const answered = list.getEntries().some((entry) => /^(fetch|script)$/.test((entry as PerformanceResourceTiming).initiatorType))
      if (!answered) return
      timers.forEach((timer) => window.clearTimeout(timer))
      // En transition : sans interrompre un affichage déjà en cours. Le dernier, ordinaire, par sécurité.
      timers = [30, 200, 700].map((delay) => window.setTimeout(() => startTransition(wake), delay))
      timers.push(window.setTimeout(wake, 2000))
    })
    observer.observe({ entryTypes: ['resource'] })
    return () => {
      observer.disconnect()
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  return null
}
