import fs from 'node:fs/promises'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getCurrentAdmin } from '@/lib/admin-access'
import { ANDROID_APPS, androidAppsDir, type AndroidAppKey } from '@/lib/android-apps'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/** Téléchargement d'une application Android (SUPER_ADMIN uniquement). */
export async function GET(_request: Request, { params }: { params: Promise<{ app: string }> }) {
  const user = await getCurrentAdmin()
  if (!user || user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { app } = await params
  if (!(app in ANDROID_APPS)) return NextResponse.json({ error: 'Application inconnue' }, { status: 404 })
  const { file } = ANDROID_APPS[app as AndroidAppKey]
  try {
    const data = await fs.readFile(path.join(androidAppsDir(), file))
    return new NextResponse(new Uint8Array(data), {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${file}"`,
        'Content-Length': String(data.length),
        'Cache-Control': 'no-store',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Fichier absent du serveur' }, { status: 404 })
  }
}
