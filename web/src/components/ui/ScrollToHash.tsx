'use client'

import { useEffect } from 'react'

/**
 * Arrivée depuis une autre page sur une section (« Car pricing » → /fr#tarifs-voitures) : l'écran de chargement s'affiche
 * avant la section, et Next ne descend donc pas jusqu'à elle. À poser à la fin de la page : la section existe alors.
 * Réessaie un court moment, le temps que les blocs du dessus prennent leur place ; s'arrête dès que le visiteur bouge.
 */
export function ScrollToHash() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (!id) return
    const started = Date.now()
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
    const stop = () => {
      window.clearInterval(timer)
      events.forEach((name) => window.removeEventListener(name, stop))
    }
    const go = () => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant', block: 'start' })
      if (Date.now() - started > 2500) stop()
    }
    const timer = window.setInterval(go, 250)
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    go()
    return stop
  }, [])
  return null
}
