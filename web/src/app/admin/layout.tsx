import type { Metadata } from 'next'
import { fontVariables } from '@/lib/fonts'
import { OfflineNotice } from '@/components/ui/OfflineNotice'
import { InstallPrompt } from '@/components/ui/InstallPrompt'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  // Fiche de l'application Android « ANABO Admin »
  manifest: '/admin.webmanifest',
}

// Même service worker que les notifications : il ajoute la page « hors ligne ».
const ADMIN_SW = { url: '/admin-sw.js', scope: '/admin/' }

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fr" className={fontVariables}>
      <body className="font-sans antialiased">
        {children}
        <OfflineNotice
          offlineText="Vous êtes hors ligne. Vérifiez votre connexion internet."
          backOnlineText="Connexion rétablie"
          serviceWorker={ADMIN_SW}
        />
        <InstallPrompt
          storageKey="anabo-install-admin"
          icon="/app-icons/admin-192.png"
          title="Installer ANABO Admin"
          text="Ajoutez l’Admin à votre écran d’accueil : il s’ouvre en un geste, en plein écran, avec les notifications."
          installLabel="Installer"
          laterLabel="Plus tard"
          iosText="Sur iPhone ou iPad : touchez le bouton Partager, puis « Sur l’écran d’accueil »."
          iosOkLabel="J’ai compris"
        />
      </body>
    </html>
  )
}
