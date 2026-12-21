import 'server-only'
import { LEGAL_IDENTITY } from '@/lib/contact'
import { sanityClient } from '@/lib/sanity'
import { SANITY_TAG } from '@/lib/content'

/**
 * Identité légale de l'entreprise (21/12/2026) : Paramètres du site > Identité légale (Sanity),
 * champ par champ ; un champ vide ou Sanity injoignable garde la valeur de lib/contact.ts.
 * Utilisée par les pages juridiques, les données Google de l'accueil et le pied des PDF (devis, reçus, fiches).
 */
export type LegalIdentity = { -readonly [K in keyof typeof LEGAL_IDENTITY]: string }

export async function getLegalIdentity(): Promise<LegalIdentity> {
  const fromSanity = await sanityClient
    .fetch<Partial<LegalIdentity> | null>(`*[_type == "siteSettings"][0].legalIdentity`, {}, { next: { revalidate: 300, tags: [SANITY_TAG] } })
    .catch(() => null)
  const merged: LegalIdentity = { ...LEGAL_IDENTITY }
  for (const key of Object.keys(merged) as (keyof LegalIdentity)[]) {
    const value = fromSanity?.[key]
    if (typeof value === 'string' && value.trim()) merged[key] = value.trim()
  }
  return merged
}

/** Deux lignes du pied de page des documents PDF. */
export async function getPdfFooter(): Promise<string[]> {
  const id = await getLegalIdentity()
  return [
    `${id.name} · ${id.legalName} · NIF ${id.nif} · STAT ${id.stat}`,
    `${id.address} · WhatsApp ${id.phone} · ${id.email} · ${id.website.replace(/^https?:\/\//, '')}`,
  ]
}
