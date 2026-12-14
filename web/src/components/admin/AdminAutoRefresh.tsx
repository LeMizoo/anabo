'use client'

import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { RotateCw } from 'lucide-react'
import { OFFLINE_BLOCKED_EVENT } from '@/components/ui/OfflineNotice'

/** Mise à jour automatique : toutes les 2 minutes si la page reste ouverte, et au retour sur l'Admin après 30 s d'absence. */
const REFRESH_EVERY_MS = 120_000
const AWAY_MS = 30_000
const CHECK_MS = 15_000
const REFRESH_EVENT = 'admin-refresh'

// Saisie commencée (champ, case cochée) et pas encore enregistrée (remis à zéro à l'envoi ou au changement de page).
let typedSinceLoad = false

/**
 * Vrai si l'utilisateur est en train d'écrire ou a commencé une saisie non enregistrée :
 * champ actif, texte tapé, case cochée ou choix modifié, fenêtre ouverte (recherche, confirmation…).
 * Dans ce cas, aucune mise à jour automatique : rien n'est effacé.
 */
function isEditing() {
  if (typedSinceLoad) return true
  const active = document.activeElement as HTMLElement | null
  if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return true
  if (document.querySelector('[role="dialog"], [aria-modal="true"], dialog[open]')) return true
  return false
}

/** Surveille la page et la met à jour d'elle-même quand c'est sans risque. À placer une fois dans la mise en page de l'Admin. */
export function AdminAutoRefresh() {
  const router = useRouter()
  const pathname = usePathname()
  const lastRefresh = useRef(Date.now())
  const hiddenAt = useRef<number | null>(null)

  // Nouvelle page : aucune saisie en cours
  useEffect(() => {
    typedSinceLoad = false
    lastRefresh.current = Date.now()
  }, [pathname])

  useEffect(() => {
    const refresh = () => {
      lastRefresh.current = Date.now()
      router.refresh()
    }
    const tryRefresh = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || document.documentElement.dataset.anaboCachedAt || isEditing()) return
      refresh()
    }
    const onInput = (event: Event) => {
      const target = event.target as HTMLElement | null
      // Tout champ modifié (texte, case cochée, liste…) bloque la mise à jour ; sauf la recherche rapide (fenêtre).
      if (target && !target.closest('[role="dialog"]')) typedSinceLoad = true
    }
    const onSubmit = () => {
      typedSinceLoad = false
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAt.current = Date.now()
        return
      }
      const away = hiddenAt.current ? Date.now() - hiddenAt.current : 0
      hiddenAt.current = null
      if (away >= AWAY_MS) tryRefresh()
    }
    // Bouton ↻ : la page vient d’être mise à jour, le compte à rebours repart de zéro.
    const onManual = () => {
      lastRefresh.current = Date.now()
    }
    const timer = window.setInterval(() => {
      if (Date.now() - lastRefresh.current >= REFRESH_EVERY_MS) tryRefresh()
    }, CHECK_MS)

    document.addEventListener('input', onInput, true)
    document.addEventListener('change', onInput, true)
    document.addEventListener('submit', onSubmit, true)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('online', tryRefresh)
    window.addEventListener(REFRESH_EVENT, onManual)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('input', onInput, true)
      document.removeEventListener('change', onInput, true)
      document.removeEventListener('submit', onSubmit, true)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('online', tryRefresh)
      window.removeEventListener(REFRESH_EVENT, onManual)
    }
  }, [router])

  return null
}

/**
 * Bouton ↻ « Actualiser » (barre du haut). Si une saisie est en cours, il demande confirmation avant de mettre à jour.
 * variant « bar » : pastille de la barre du haut (ordinateur) ; « icon » : bouton de la barre du menu (téléphone).
 */
export function AdminRefreshButton({ variant = 'bar' }: { variant?: 'bar' | 'icon' }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [spinning, setSpinning] = useState(false)

  const onClick = useCallback(() => {
    // Hors ligne (ou page venue de l’appareil) : mise à jour impossible, le bandeau le dit.
    if (!navigator.onLine || document.documentElement.dataset.anaboCachedAt) {
      window.dispatchEvent(new Event(OFFLINE_BLOCKED_EVENT))
      return
    }
    if (typedSinceLoad && !window.confirm('Une saisie n’est pas encore enregistrée. Actualiser quand même la page ?')) return
    setSpinning(true)
    window.setTimeout(() => setSpinning(false), 700)
    startTransition(() => {
      window.dispatchEvent(new Event(REFRESH_EVENT))
      router.refresh()
    })
  }, [router])

  const icon = <RotateCw className={`${variant === 'icon' ? 'h-5 w-5' : 'h-3.5 w-3.5'} ${pending || spinning ? 'animate-spin motion-reduce:animate-none' : ''}`} aria-hidden="true" />
  if (variant === 'icon')
    return (
      <button type="button" onClick={onClick} aria-label="Actualiser la page" title="Actualiser la page" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10">
        {icon}
      </button>
    )
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Actualiser la page"
      title="Actualiser la page (mise à jour automatique toutes les 2 minutes, jamais pendant une saisie)"
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/70 transition hover:bg-white/15 hover:text-white"
    >
      {icon}
    </button>
  )
}
