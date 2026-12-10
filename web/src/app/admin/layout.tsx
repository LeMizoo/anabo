import type { Metadata } from 'next'
import { fontVariables } from '@/lib/fonts'
import { OfflineNotice } from '@/components/ui/OfflineNotice'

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
      </body>
    </html>
  )
}
