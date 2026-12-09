import path from 'node:path'

// Applications Android (TWA) : fichiers APK rangés hors du dossier public, téléchargés depuis l'Admin.
export const ANDROID_APPS = {
  roadtrip: {
    name: 'ANABO Roadtrip',
    description: 'Le site public pour les voyageurs : circuits, demande de devis, espace My Way.',
    file: 'anabo-roadtrip.apk',
    icon: '/app-icons/roadtrip-192.png',
  },
  admin: {
    name: 'ANABO Admin',
    description: 'L’Admin dans une application : demandes, planning, chauffeurs et notifications.',
    file: 'anabo-admin.apk',
    icon: '/app-icons/admin-192.png',
  },
} as const

export type AndroidAppKey = keyof typeof ANDROID_APPS

export const androidAppsDir = () => path.join(process.cwd(), 'private-apps')
