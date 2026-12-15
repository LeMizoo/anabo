'use client'

import { useEffect, useState } from 'react'
import { useConsent } from '@/lib/consent'
import { useInstallPrompt } from '@/lib/install-prompt'
import { PUBLIC_NEWS_EVENT } from '@/lib/public-news'
import Image from 'next/image'
import { Download, Share } from 'lucide-react'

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
  const { standalone, canPrompt, ios, promptInstall } = useInstallPrompt()
  const deferred = canPrompt
  const [consentOk, setConsentOk] = useState(!waitForCookieConsent)
  const [hidden, setHidden] = useState(true)

  useEffect(() => {
    let snoozed = false
    try {
      const value = localStorage.getItem(storageKey)
      snoozed = value === 'installed' || (value !== null && Date.now() - Number(value) < SNOOZE_MS)
    } catch {
      // Stockage indisponible : on affiche le message.
    }
    if (!snoozed) setHidden(false)
  }, [storageKey])

  useEffect(() => {
    if (!standalone) return
    setHidden(true)
    try { if (localStorage.getItem(storageKey) !== null) localStorage.setItem(storageKey, 'installed') } catch {}
  }, [standalone, storageKey])

  // Site public : attendre le choix de cookies, et ne rien proposer si « Proposer l'installation » est décoché.
  const { consent } = useConsent()
  useEffect(() => {
    if (!waitForCookieConsent) return
    setConsentOk(Boolean(consent?.install))
  }, [waitForCookieConsent, consent])

  // Carte « Nouveau sur le site » ouverte (PublicNews, même emplacement) : attendre qu'elle soit fermée.
  const [newsOpen, setNewsOpen] = useState(false)
  useEffect(() => {
    const onNews = (event: Event) => setNewsOpen(Boolean((event as CustomEvent<boolean>).detail))
    window.addEventListener(PUBLIC_NEWS_EVENT, onNews)
    return () => window.removeEventListener(PUBLIC_NEWS_EVENT, onNews)
  }, [])

  const later = () => {
    setHidden(true)
    try { localStorage.setItem(storageKey, String(Date.now())) } catch {}
  }

  const install = async () => {
    const outcome = await promptInstall()
    if (!outcome) return
    setHidden(true)
    // Refus dans la fenêtre du navigateur : compté comme « Plus tard ».
    try { localStorage.setItem(storageKey, outcome === 'accepted' ? 'installed' : String(Date.now())) } catch {}
  }

  // Le navigateur doit proposer l'installation (Chrome, Edge, Samsung…) ; sur iPhone, on explique la marche à suivre.
  if (hidden || newsOpen || standalone || !consentOk || (!deferred && !ios)) return null

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={title}
      data-install-prompt=""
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
