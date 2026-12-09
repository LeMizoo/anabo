'use client'

import { useEffect, useState } from 'react'

/**
 * Préférences de cookies et de confort, enregistrées sur l'appareil (clé `cookie-consent`).
 * Anciennes valeurs encore lues : 'accepted' (tout accepté) et 'declined' (contenus tiers refusés).
 */
export const CONSENT_KEY = 'cookie-consent'
export const CONSENT_EVENT = 'cookie-consent-change'

export type ConsentCategory = 'reviews' | 'maps' | 'install' | 'offline'
export type Consent = Record<ConsentCategory, boolean>

export const CONSENT_CATEGORIES: ConsentCategory[] = ['reviews', 'maps', 'install', 'offline']

/** Cases proposées par défaut dans « Personnaliser » : le confort sur l'appareil oui, les services tiers non. */
export const DEFAULT_CONSENT: Consent = { reviews: false, maps: false, install: true, offline: true }
export const ALL_ACCEPTED: Consent = { reviews: true, maps: true, install: true, offline: true }
export const ALL_REFUSED: Consent = { reviews: false, maps: false, install: false, offline: false }

/** Choix enregistré, ou null si le visiteur n'a encore rien choisi. */
export function readConsent(): Consent | null {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(CONSENT_KEY)
  } catch {
    return null
  }
  if (!raw) return null
  if (raw === 'accepted') return { ...ALL_ACCEPTED }
  if (raw === 'declined') return { reviews: false, maps: false, install: true, offline: true }
  try {
    const parsed = JSON.parse(raw) as Partial<Consent>
    const out = { ...ALL_REFUSED }
    for (const key of CONSENT_CATEGORIES) out[key] = parsed[key] === true
    return out
  } catch {
    return null
  }
}

export function writeConsent(consent: Consent) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...consent, v: 2, date: new Date().toISOString() }))
  } catch {
    // Stockage indisponible (navigation privée stricte) : le choix vaut pour cette page seulement.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: consent }))
}

/** Active une seule catégorie (bouton « Afficher la carte », « Afficher les avis »…). */
export function allowCategory(category: ConsentCategory) {
  writeConsent({ ...(readConsent() ?? DEFAULT_CONSENT), [category]: true })
}

/** Choix courant, mis à jour dès qu'il change (bandeau, page Préférences, autre onglet). */
export function useConsent() {
  const [state, setState] = useState<{ ready: boolean; consent: Consent | null }>({ ready: false, consent: null })
  useEffect(() => {
    const update = (e?: Event) => {
      const detail = e instanceof CustomEvent ? (e.detail as Consent | undefined) : undefined
      setState({ ready: true, consent: detail ?? readConsent() })
    }
    update()
    const onStorage = (e: StorageEvent) => {
      if (e.key === CONSENT_KEY) update()
    }
    window.addEventListener(CONSENT_EVENT, update)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(CONSENT_EVENT, update)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  return state
}
