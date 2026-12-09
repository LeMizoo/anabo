import fs from 'node:fs/promises'
import path from 'node:path'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { Download, Smartphone } from 'lucide-react'
import { getCurrentAdmin } from '@/lib/admin-access'
import { ANDROID_APPS, androidAppsDir, type AndroidAppKey } from '@/lib/android-apps'

export const dynamic = 'force-dynamic'

async function fileInfo(file: string) {
  try {
    const stat = await fs.stat(path.join(androidAppsDir(), file))
    return { size: stat.size, date: stat.mtime }
  } catch {
    return null
  }
}

export default async function AndroidAppsPage() {
  const me = await getCurrentAdmin()
  if (!me || me.role !== 'SUPER_ADMIN') redirect('/admin/dashboard')

  const apps = await Promise.all(
    (Object.keys(ANDROID_APPS) as AndroidAppKey[]).map(async (key) => ({ key, ...ANDROID_APPS[key], info: await fileInfo(ANDROID_APPS[key].file) })),
  )

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
          <Smartphone className="h-6 w-6 text-accent" /> Applications Android
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Les deux applications ouvrent roadtrip.anabo.mg en plein écran. Elles se mettent à jour toutes seules à chaque mise en ligne du site : inutile de les réinstaller.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {apps.map((app) => (
          <div key={app.key} className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <Image src={app.icon} alt="" width={56} height={56} className="rounded-2xl shadow-sm" />
              <div>
                <p className="font-semibold text-gray-900">{app.name}</p>
                {app.info && (
                  <p className="text-xs text-gray-500">
                    {(app.info.size / 1024 / 1024).toFixed(1)} Mo · {app.info.date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                )}
              </div>
            </div>
            <p className="mt-3 flex-1 text-sm text-gray-600">{app.description}</p>
            {app.info ? (
              <a href={`/admin/applications/telecharger/${app.key}`} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover">
                <Download className="h-4 w-4" /> Télécharger l’APK
              </a>
            ) : (
              <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Fichier pas encore envoyé sur le serveur.</p>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-700 shadow-sm">
        <p className="font-semibold text-gray-900">Installer sur un téléphone Android</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Ouvrez cette page sur le téléphone (connecté à l’Admin) et touchez <strong>Télécharger l’APK</strong>.</li>
          <li>Ouvrez le fichier téléchargé. Android demande d’autoriser l’installation depuis le navigateur : acceptez pour cette fois.</li>
          <li>Touchez <strong>Installer</strong>. L’icône apparaît avec les autres applications.</li>
        </ol>
        <p className="mt-3 text-xs text-gray-500">L’application Admin demande de se connecter comme sur le site. Les notifications de l’Admin s’activent depuis « Mon compte », comme dans Chrome.</p>
      </div>
    </div>
  )
}
