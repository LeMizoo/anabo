import { randomBytes } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { prisma } from '@/lib/prisma'
import { DOCUMENT_KINDS, MAX_DOCUMENT_SIZE, type DocumentKind } from '@/lib/document-kinds'

/**
 * Dossier privé des documents : en dehors du site et du dossier de l'application,
 * donc jamais accessible par une adresse web et conservé lors des déploiements.
 * Sur le serveur : /home/<compte>/anabo-documents (modifiable avec DOCUMENTS_DIR).
 */
export function documentsDir() {
  return process.env.DOCUMENTS_DIR || path.join(os.homedir(), 'anabo-documents')
}

/** Type réel du fichier d'après ses premiers octets (l'extension ou le type annoncé ne suffisent pas). */
export function detectFileType(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null
  if (buf.subarray(0, 4).toString('latin1') === '%PDF') return { mime: 'application/pdf', ext: 'pdf' }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' }
  if (buf[0] === 0x89 && buf.subarray(1, 4).toString('latin1') === 'PNG') return { mime: 'image/png', ext: 'png' }
  if (buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return { mime: 'image/webp', ext: 'webp' }
  if (buf.subarray(4, 8).toString('latin1') === 'ftyp') {
    const brand = buf.subarray(8, 12).toString('latin1')
    if (['heic', 'heix', 'hevc', 'mif1', 'msf1', 'heif'].includes(brand)) return { mime: 'image/heic', ext: 'heic' }
  }
  return null
}

/** Nom d'origine nettoyé (affichage et téléchargement uniquement). */
export function cleanFileName(name: string) {
  const base = path.basename(String(name || 'document')).replace(/[\u0000-\u001f"\\/<>:|?*]/g, '_').trim()
  return (base || 'document').slice(0, 150)
}

function resolveStored(storedName: string) {
  const root = path.resolve(documentsDir())
  const full = path.resolve(root, storedName)
  if (!full.startsWith(root + path.sep)) throw new Error('Chemin de document invalide.')
  return full
}

export async function readDocumentFile(storedName: string) {
  return readFile(resolveStored(storedName))
}

export type UploadResult = { ok: true; id: string } | { ok: false; error: string; status: number }

/**
 * Vérifie et range un fichier envoyé, puis l'enregistre en base.
 * Erreurs renvoyées en français ; la page client affiche son propre message traduit selon le code HTTP.
 */
export async function storeUploadedDocument(input: {
  quoteId: string
  file: FormDataEntryValue | null
  kind: string
  note: string | null
  source: 'CLIENT' | 'EQUIPE'
  uploadedBy: string
  sharedWithClient?: boolean
}): Promise<UploadResult> {
  const { file } = input
  if (!file || typeof file === 'string') return { ok: false, error: 'Aucun fichier reçu.', status: 400 }
  if (file.size === 0) return { ok: false, error: 'Le fichier est vide.', status: 400 }
  if (file.size > MAX_DOCUMENT_SIZE) return { ok: false, error: 'Fichier trop lourd (8 Mo maximum).', status: 413 }
  const kind = (DOCUMENT_KINDS as readonly string[]).includes(input.kind) ? (input.kind as DocumentKind) : 'AUTRE'
  const buffer = Buffer.from(await file.arrayBuffer())
  const type = detectFileType(buffer)
  if (!type) return { ok: false, error: 'Format non accepté : PDF, JPG, PNG, WEBP ou HEIC uniquement.', status: 415 }

  const storedName = `${input.quoteId}/${Date.now().toString(36)}-${randomBytes(8).toString('hex')}.${type.ext}`
  try {
    await mkdir(path.dirname(resolveStored(storedName)), { recursive: true, mode: 0o700 })
    await writeFile(resolveStored(storedName), buffer, { mode: 0o600 })
  } catch (error) {
    console.error('[documents] Écriture impossible :', error)
    return { ok: false, error: 'Enregistrement du fichier impossible sur le serveur.', status: 500 }
  }
  try {
    const doc = await prisma.quoteDocument.create({
      data: {
        quoteId: input.quoteId,
        kind,
        originalName: cleanFileName(file.name),
        storedName,
        mimeType: type.mime,
        size: buffer.length,
        source: input.source,
        uploadedBy: input.uploadedBy.slice(0, 191),
        note: input.note ? input.note.slice(0, 500) : null,
        sharedWithClient: input.source === 'EQUIPE' ? !!input.sharedWithClient : false,
        seenAt: input.source === 'EQUIPE' ? new Date() : null,
      },
      select: { id: true },
    })
    return { ok: true, id: doc.id }
  } catch (error) {
    console.error('[documents] Enregistrement en base impossible :', error)
    return { ok: false, error: 'Enregistrement impossible : exécutez d’abord le script 0022_quote_documents_phpmyadmin.sql.', status: 500 }
  }
}

/** Réponse HTTP d'un document (affiché dans le navigateur quand c'est possible). */
export async function documentResponse(doc: { storedName: string; mimeType: string; originalName: string }, download = false) {
  let data: Buffer
  try {
    data = await readDocumentFile(doc.storedName)
  } catch {
    return new Response('Fichier introuvable sur le serveur.', { status: 404 })
  }
  const inline = !download && doc.mimeType !== 'image/heic'
  const ascii = doc.originalName.replace(/[^\x20-\x7e]/g, '_')
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
    },
  })
}
