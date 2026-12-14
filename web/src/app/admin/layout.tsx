import type { Metadata } from 'next'
import { fontVariables } from '@/lib/fonts'
import { OfflineNotice } from '@/components/ui/OfflineNotice'
import { adminThemeInitScript } from '@/lib/admin-theme'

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
    <html lang="fr" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* Thème clair / sombre choisi sur l'appareil, appliqué avant l'affichage (pas de flash blanc) */}
        <script dangerouslySetInnerHTML={{ __html: adminThemeInitScript }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <OfflineNotice
          offlineText="Vous êtes hors ligne."
          savedPagesText="Les pages déjà ouvertes restent consultables ; mise à jour et enregistrement impossibles jusqu’au retour de la connexion."
          cachedText="Hors ligne : vous consultez la version du {date}. Mise à jour impossible jusqu’au retour de la connexion."
          blockedText="Impossible hors ligne : rien n’a été envoyé ni mis à jour. Réessayez dès le retour de la connexion."
          backOnlineText="Connexion rétablie"
          locale="fr"
          serviceWorker={ADMIN_SW}
        />
      </body>
    </html>
  )
}
