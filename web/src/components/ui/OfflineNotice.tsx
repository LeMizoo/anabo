'use client'

import { useEffect, useRef, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { useConsent } from '@/lib/consent'

type Props = {
  offlineText: string
  backOnlineText: string
  /** Service worker qui affiche la page « hors ligne » si une page est ouverte sans connexion. */
  serviceWorker?: { url: string; scope: string }
  /** Site public : n'installe la page hors ligne que si le visiteur l'a acceptée (préférences de cookies). */
  requireConsent?: boolean
}

/** Bandeau affiché quand la connexion internet est perdue, puis « Connexion rétablie » à son retour. */
export function OfflineNotice({ offlineText, backOnlineText, serviceWorker, requireConsent = false }: Props) {
  const { ready, consent } = useConsent()
  const swAllowed = !requireConsent || Boolean(consent?.offline)
  const swRefused = requireConsent && ready && consent !== null && !consent.offline
  const [state, setState] = useState<'online' | 'offline' | 'back'>('online')
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    if (!navigator.onLine) setState('offline')
    const goOffline = () => {
      clearTimeout(timer.current)
      setState('offline')
    }
    const goOnline = () => {
      setState('back')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setState('online'), 4000)
    }
    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
      clearTimeout(timer.current)
    }
  }, [])

  const swUrl = serviceWorker?.url
  const swScope = serviceWorker?.scope
  useEffect(() => {
    if (!swUrl || !swScope || !('serviceWorker' in navigator)) return
    if (swAllowed) {
      navigator.serviceWorker.register(swUrl, { scope: swScope }).catch(() => {
        // Sans service worker, le bandeau fonctionne quand même.
      })
    } else if (swRefused) {
      // Page hors ligne refusée : on retire ce service worker (et lui seul) et son cache.
      const scopeUrl = new URL(swScope, window.location.origin).href
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) if (reg.scope === scopeUrl) reg.unregister()
      }).catch(() => {})
      if ('caches' in window) {
        caches.keys().then((keys) => keys.filter((k) => k.startsWith('anabo-offline-')).forEach((k) => caches.delete(k))).catch(() => {})
      }
    }
  }, [swUrl, swScope, swAllowed, swRefused])

  if (state === 'online') return null
  const offline = state === 'offline'
  const Icon = offline ? WifiOff : Wifi
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-0 top-3 z-[70] mx-auto flex w-fit max-w-[92vw] items-center gap-2.5 rounded-full px-5 py-3 text-sm font-medium text-white shadow-xl print:hidden ${offline ? 'bg-amber-700' : 'bg-green-700'}`}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>{offline ? offlineText : backOnlineText}</span>
    </div>
  )
}
