'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Download, Share } from 'lucide-react'

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

type Props = {
  /** Clé de mémorisation (site public et Admin séparés). */
  storageKey: string
  icon: string
  title: string
  text: string
  installLabel: string
  laterLabel: string
  iosText: string
  iosOkLabel: string
  /** Site public : attendre que le visiteur ait répondu au bandeau des cookies. */
  waitForCookieConsent?: boolean
}

// Après « Plus tard », le message revient au bout de 14 jours.
const SNOOZE_MS = 14 * 24 * 60 * 60 * 1000

/**
 * Message « Installer sur l'appareil » : reste affiché tant que le visiteur n'a pas choisi
 * « Installer » ou « Plus tard ». Masqué si le site est déjà installé (application ou écran d'accueil).
 */
export function InstallPrompt({ storageKey, icon, title, text, installLabel, laterLabel, iosText, iosOkLabel, waitForCookieConsent }: Props) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [ios, setIos] = useState(false)
  const [consentOk, setConsentOk] = useState(!waitForCookieConsent)
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
    let snoozed = false
    try {
      const value = localStorage.getItem(storageKey)
      snoozed = value === 'installed' || (value !== null && Date.now() - Number(value) < SNOOZE_MS)
    } catch {
      // Stockage indisponible : on affiche le message.
    }
    if (standalone || snoozed) return
    setHidden(false)

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    setIos(isIos)

    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setHidden(true)
      try { localStorage.setItem(storageKey, 'installed') } catch {}
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [storageKey])

  useEffect(() => {
    if (!waitForCookieConsent) return
    const check = () => {
      try { setConsentOk(localStorage.getItem('cookie-consent') !== null) } catch { setConsentOk(true) }
    }
    check()
    window.addEventListener('cookie-consent-change', check)
    window.addEventListener('storage', check)
    return () => {
      window.removeEventListener('cookie-consent-change', check)
      window.removeEventListener('storage', check)
    }
  }, [waitForCookieConsent])

  const later = () => {
    setHidden(true)
    try { localStorage.setItem(storageKey, String(Date.now())) } catch {}
  }

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    setDeferred(null)
    setHidden(true)
    // Refus dans la fenêtre du navigateur : compté comme « Plus tard ».
    try { localStorage.setItem(storageKey, outcome === 'accepted' ? 'installed' : String(Date.now())) } catch {}
  }

  // Le navigateur doit proposer l'installation (Chrome, Edge, Samsung…) ; sur iPhone, on explique la marche à suivre.
  if (hidden || !consentOk || (!deferred && !ios)) return null

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={title}
      className="fixed bottom-4 left-3 right-20 z-[65] rounded-2xl border border-accent/30 bg-white p-4 shadow-2xl sm:left-4 sm:right-auto sm:w-[22rem] print:hidden"
    >
      <div className="flex items-start gap-3">
        <Image src={icon} alt="" width={48} height={48} unoptimized className="h-12 w-12 shrink-0 rounded-xl shadow-sm" />
        <div className="min-w-0">
          <p className="font-semibold text-ink">{title}</p>
          <p className="mt-0.5 text-sm leading-snug text-gray-600">{ios && !deferred ? iosText : text}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <button type="button" onClick={later} className="rounded-full px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100">
          {ios && !deferred ? iosOkLabel : laterLabel}
        </button>
        {deferred && (
          <button type="button" onClick={install} className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover">
            <Download aria-hidden="true" className="h-4 w-4" /> {installLabel}
          </button>
        )}
        {ios && !deferred && <Share aria-hidden="true" className="h-5 w-5 text-accent" />}
      </div>
    </div>
  )
}
