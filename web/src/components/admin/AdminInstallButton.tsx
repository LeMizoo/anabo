'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
import { useInstallPrompt } from '@/lib/install-prompt'

/**
 * « Installer sur l'appareil » : menu Admin (fond sombre) et page de connexion (variant « light »),
 * masqué si l'Admin est déjà ouvert comme application.
 */
export function AdminInstallButton({ variant = 'dark' }: { variant?: 'dark' | 'light' }) {
  const light = variant === 'light'
  const { ready, standalone, canPrompt, ios, promptInstall } = useInstallPrompt()
  const [help, setHelp] = useState(false)

  if (!ready || standalone) return null

  const onClick = async () => {
    if (canPrompt) {
      const outcome = await promptInstall()
      if (outcome === 'accepted') {
        try { localStorage.setItem('anabo-install-admin', 'installed') } catch {}
      }
      return
    }
    setHelp((v) => !v)
  }

  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        aria-expanded={canPrompt ? undefined : help}
        className={light
          ? 'flex w-full items-center justify-center gap-2 rounded-lg border border-accent/40 bg-white px-4 py-3 text-sm font-semibold text-accent transition-colors hover:bg-accent/5'
          : 'flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-accent-light transition-colors hover:bg-white/10 hover:text-white'}
      >
        <Download className="h-5 w-5" aria-hidden="true" />
        <span className={light ? '' : 'font-medium'}>Installer sur l’appareil</span>
      </button>
      {help && (
        <p className={light ? 'mt-2 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-700' : 'mx-2 mb-1 rounded-lg bg-white/10 p-3 text-xs leading-relaxed text-white/80'}>
          {ios
            ? 'Sur iPhone ou iPad (Safari) : touchez le bouton Partager, puis « Sur l’écran d’accueil ».'
            : 'Ouvrez le menu du navigateur (⋮ ou ⋯), puis choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ». Si l’option n’apparaît pas, l’Admin est peut-être déjà installé sur cet appareil.'}
        </p>
      )}
    </div>
  )
}
