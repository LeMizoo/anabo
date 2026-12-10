'use client'

import { useEffect, useState } from 'react'

/**
 * Proposition d'installation du navigateur (Chrome, Edge, Samsung…), partagée entre
 * la fenêtre « Installer » et le bouton du menu Admin. L'événement n'arrive qu'une fois :
 * il est capté dès le chargement du script et gardé ici.
 */
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferred = event as BeforeInstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferred = null
    notify()
  })
}

export type InstallState = {
  /** Déjà ouvert comme application (écran d'accueil) ou installé pendant la visite */
  standalone: boolean
  /** Le navigateur peut afficher sa fenêtre d'installation */
  canPrompt: boolean
  ios: boolean
  ready: boolean
}

export function useInstallPrompt() {
  const [state, setState] = useState<InstallState>({ standalone: false, canPrompt: false, ios: false, ready: false })

  useEffect(() => {
    const read = () => {
      const standalone =
        installed ||
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as { standalone?: boolean }).standalone === true
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
      setState({ standalone, canPrompt: !!deferred, ios, ready: true })
    }
    read()
    listeners.add(read)
    return () => {
      listeners.delete(read)
    }
  }, [])

  /** Ouvre la fenêtre d'installation du navigateur ; renvoie le choix, ou null si indisponible. */
  const promptInstall = async (): Promise<'accepted' | 'dismissed' | null> => {
    const event = deferred
    if (!event) return null
    await event.prompt()
    const { outcome } = await event.userChoice
    deferred = null
    if (outcome === 'accepted') installed = true
    notify()
    return outcome
  }

  return { ...state, promptInstall }
}
