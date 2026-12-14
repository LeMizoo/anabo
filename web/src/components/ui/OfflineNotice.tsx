'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ban, Wifi, WifiOff } from 'lucide-react'
import { useConsent } from '@/lib/consent'

/** Évènement envoyé par un bouton qui a besoin d'internet (↻ Actualiser…) quand il est utilisé hors ligne. */
export const OFFLINE_BLOCKED_EVENT = 'anabo-offline-blocked'

/** Vrai si la page affichée est une version gardée sur l'appareil (servie hors ligne par le service worker). */
function cachedAt(): number | null {
  const value = Number(document.documentElement.dataset.anaboCachedAt)
  return value > 0 ? value : null
}

/** Vrai si l'utilisateur écrit ou a modifié un champ : la page n'est alors pas rechargée d'elle-même. */
function isTyping() {
  const active = document.activeElement as HTMLElement | null
  return Boolean(active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)))
}

type Props = {
  offlineText: string
  backOnlineText: string
  /** Ajouté au message hors ligne quand les pages déjà vues restent consultables (service worker actif). */
  savedPagesText: string
  /** Page affichée depuis l'appareil : « … version du {date} … ». */
  cachedText: string
  /** Envoi d'un formulaire ou mise à jour tentés hors ligne. */
  blockedText: string
  /** Langue de la date (fr, en, it). */
  locale: string
  /** Service worker : pages consultables hors ligne et page « hors ligne ». */
  serviceWorker?: { url: string; scope: string }
  /** Site public : n'installe le service worker que si le visiteur l'a accepté (préférences de cookies). */
  requireConsent?: boolean
  /** Met la page à jour au retour de la connexion (l'Admin le fait déjà avec sa mise à jour automatique). */
  refreshOnReconnect?: boolean
}

/**
 * Bandeau « hors ligne » : averti dès que la connexion tombe, date de la version affichée si la page vient de l'appareil,
 * envois de formulaires bloqués (rien n'est perdu ni envoyé à moitié), puis « Connexion rétablie » et mise à jour de la page.
 */
export function OfflineNotice({
  offlineText,
  backOnlineText,
  savedPagesText,
  cachedText,
  blockedText,
  locale,
  serviceWorker,
  requireConsent = false,
  refreshOnReconnect = false,
}: Props) {
  const router = useRouter()
  const { ready, consent } = useConsent()
  const swAllowed = !requireConsent || Boolean(consent?.offline)
  const swRefused = requireConsent && ready && consent !== null && !consent.offline
  const [state, setState] = useState<'online' | 'offline' | 'back'>('online')
  const [blocked, setBlocked] = useState(false)
  const [savedPages, setSavedPages] = useState(false)
  const [versionDate, setVersionDate] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const blockedTimer = useRef<ReturnType<typeof setTimeout>>()
  const offlineRef = useRef(false)

  const showBlocked = useCallback(() => {
    setBlocked(true)
    clearTimeout(blockedTimer.current)
    blockedTimer.current = setTimeout(() => setBlocked(false), 4500)
  }, [])

  useEffect(() => {
    const setOffline = (value: boolean) => {
      offlineRef.current = value
      if (value) document.documentElement.dataset.offline = ''
      else delete document.documentElement.dataset.offline
    }
    const goOffline = () => {
      clearTimeout(timer.current)
      setOffline(true)
      setState('offline')
    }
    const goOnline = () => {
      if (!offlineRef.current) return
      setOffline(false)
      setState('back')
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setState('online'), 4000)
      if (!isTyping()) {
        // Page venue de l'appareil : rechargée en entier ; sinon simple mise à jour des données.
        if (cachedAt()) window.location.reload()
        else if (refreshOnReconnect) router.refresh()
      }
    }

    const stamp = cachedAt()
    if (stamp) {
      setVersionDate(new Date(stamp).toLocaleString(locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))
    }
    if (!navigator.onLine || stamp) goOffline()

    // Page venue de l'appareil alors que le téléphone se croit connecté (réseau faible) : on vérifie la connexion régulièrement.
    const probe = stamp
      ? window.setInterval(() => {
          if (!navigator.onLine) return
          fetch(`/manifest.webmanifest?ping=${Date.now()}`, { cache: 'no-store' }).then((res) => res.ok && goOnline()).catch(() => {})
        }, 20_000)
      : undefined

    // Hors ligne : les envois de formulaires sont bloqués avant d'atteindre l'application (rien n'est perdu).
    const onSubmit = (event: Event) => {
      if (!offlineRef.current) return
      event.preventDefault()
      event.stopImmediatePropagation()
      showBlocked()
    }

    window.addEventListener('offline', goOffline)
    window.addEventListener('online', goOnline)
    window.addEventListener('submit', onSubmit, true)
    window.addEventListener(OFFLINE_BLOCKED_EVENT, showBlocked)
    return () => {
      window.removeEventListener('offline', goOffline)
      window.removeEventListener('online', goOnline)
      window.removeEventListener('submit', onSubmit, true)
      window.removeEventListener(OFFLINE_BLOCKED_EVENT, showBlocked)
      if (probe) window.clearInterval(probe)
      clearTimeout(timer.current)
      clearTimeout(blockedTimer.current)
    }
  }, [locale, refreshOnReconnect, router, showBlocked])

  const swUrl = serviceWorker?.url
  const swScope = serviceWorker?.scope
  useEffect(() => {
    if (!swUrl || !swScope || !('serviceWorker' in navigator)) return
    if (swAllowed) {
      navigator.serviceWorker.register(swUrl, { scope: swScope }).then(() => setSavedPages(true)).catch(() => {
        // Sans service worker, le bandeau fonctionne quand même.
      })
    } else if (swRefused) {
      // Pages hors ligne refusées : on retire ce service worker (et lui seul) et tout ce qu'il a gardé.
      const scopeUrl = new URL(swScope, window.location.origin).href
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const reg of regs) if (reg.scope === scopeUrl) reg.unregister()
      }).catch(() => {})
      if ('caches' in window) {
        caches.keys().then((keys) => keys.filter((k) => k.startsWith('anabo-offline-') || k.startsWith('anabo-site-')).forEach((k) => caches.delete(k))).catch(() => {})
      }
    }
  }, [swUrl, swScope, swAllowed, swRefused])

  if (state === 'online' && !blocked) return null
  const offline = state === 'offline'
  const Icon = blocked ? Ban : offline ? WifiOff : Wifi
  const text = blocked
    ? blockedText
    : offline
      ? versionDate
        ? cachedText.replace('{date}', versionDate)
        : savedPages
          ? `${offlineText} ${savedPagesText}`
          : offlineText
      : backOnlineText
  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed inset-x-0 bottom-24 z-[70] mx-auto flex w-fit max-w-[92vw] items-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-medium text-white shadow-xl print:hidden sm:rounded-full md:bottom-6 ${blocked ? 'bg-red-700' : offline ? 'bg-amber-700' : 'bg-green-700'}`}
    >
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span>{text}</span>
    </div>
  )
}
