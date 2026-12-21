import 'server-only'
import type { Locale } from '@/lib/i18n'
import { getLegalIdentity, type LegalIdentity } from '@/lib/legal-identity'
import { sanityClient } from '@/lib/sanity'
import { SANITY_TAG } from '@/lib/content'

/**
 * Pages juridiques (confidentialité, CGU, avertissement, paiement, cookies, annulation) : textes dans Sanity
 * (menu « Pages juridiques », un document par page et par langue) depuis le 21/12/2026.
 * Identité de l'entreprise : Paramètres du site > Identité légale (lib/legal-identity.ts) ; paiement : Admin.
 */

/** Numéros affichés sans retour à la ligne au milieu. */
export const nbsp = (value: string) => value.replace(/ /g, '\u00a0')

export type LegalPageKey = 'privacy-policy' | 'terms' | 'disclaimer' | 'payment-terms' | 'cookie-preferences' | 'cancellation'

type PortableBlock = { _type: string; _key: string; style?: string; listItem?: string; level?: number; markDefs?: { _key: string; _type: string; href?: string }[]; children?: { _type: string; _key: string; text: string; marks?: string[] }[] }

export type LegalSection = {
  _key: string
  title: string
  body?: PortableBlock[]
  companyIdentity?: boolean
  showWhen?: 'always' | 'deposit'
  tone?: 'card' | 'note'
  anchor?: string
}

export type LegalPageContent = {
  title: string
  description?: string
  intro?: string
  sections: LegalSection[]
  updated?: string
  emailSubject?: string
  /** Lignes « identité de l'entreprise », ajoutées aux sections qui la demandent. */
  identity?: string[]
}

/** Valeurs lues dans Admin > Paiement et acompte, insérées dans les textes ({deposit}, {method}, {phone}, {holder}). */
export type PaymentValues = { deposit: number; method: string; phone: string; holder: string | null }

// Identité de l'entreprise, reprise sur les pages qui en ont besoin.
const identityLines = (ID: LegalIdentity): Record<Locale, string[]> => ({
  fr: [
    `Nom commercial : ${ID.name}`,
    `Raison sociale : ${ID.legalName}`,
    `Activité : ${ID.activity}`,
    `Descriptif commercial : ${ID.commercialDescription}`,
    `Adresse : ${ID.address}`,
    `Téléphone / WhatsApp : ${nbsp(ID.phone)}`,
    `E-mail : ${ID.email}`,
    `Domaine principal : ${ID.mainDomain}`,
    `Sous-domaine du site : ${ID.website}`,
    `Alias : ${ID.domainAlias}`,
    `NIF : ${ID.nif} · STAT : ${ID.stat}`,
  ],
  en: [
    `Trade name: ${ID.name}`,
    `Registered name / legal form: ${ID.legalName}`,
    `Activity: Vehicle rental with a driver-guide and organisation of tourist tours in Madagascar.`,
    `Commercial description: ${ID.commercialDescription}`,
    `Address: ${ID.address}`,
    `Telephone / WhatsApp: ${nbsp(ID.phone)}`,
    `Email: ${ID.email}`,
    `Main domain: ${ID.mainDomain}`,
    `Website subdomain: ${ID.website}`,
    `Alias: ${ID.domainAlias}`,
    `Tax ID (NIF): ${ID.nif} · Statistical ID (STAT): ${ID.stat}`,
  ],
  it: [
    `Nome commerciale: ${ID.name}`,
    `Ragione sociale / forma giuridica: ${ID.legalName}`,
    `Attività: Noleggio di veicoli con autista-guida e organizzazione di circuiti turistici in Madagascar.`,
    `Descrizione commerciale: ${ID.commercialDescription}`,
    `Indirizzo: ${ID.address}`,
    `Telefono / WhatsApp: ${nbsp(ID.phone)}`,
    `E-mail: ${ID.email}`,
    `Dominio principale: ${ID.mainDomain}`,
    `Sottodominio del sito: ${ID.website}`,
    `Alias: ${ID.domainAlias}`,
    `Codice fiscale (NIF): ${ID.nif} · Numero statistico (STAT): ${ID.stat}`,
  ],
})


const HOLDER = {
  fr: (h: string) => ` (titulaire : ${h})`,
  en: (h: string) => ` (account holder: ${h})`,
  it: (h: string) => ` (intestatario: ${h})`,
}

const legalPageQuery = `*[_type == "legalPage" && key == $key && language == $locale && !(_id in path("drafts.**"))][0]{
  title, description, intro, updated, emailSubject,
  sections[]{ _key, title, body, companyIdentity, showWhen, tone, anchor }
}`

/**
 * Lit la page dans Sanity et remplace les repères. Une erreur de Sanity est relancée :
 * le site garde alors la dernière version en cache au lieu d'afficher une page vide.
 */
export async function getLegalPage(key: LegalPageKey, locale: string, payment?: PaymentValues): Promise<LegalPageContent | null> {
  if (!['en', 'fr', 'it'].includes(locale)) return null
  const [page, ID] = await Promise.all([
    sanityClient.fetch<LegalPageContent | null>(legalPageQuery, { key, locale }, { next: { revalidate: 300, tags: [SANITY_TAG] } }),
    getLegalIdentity(),
  ])
  if (!page) return null
  const values: Record<string, string> = {
    '{companyPhone}': nbsp(ID.phone),
    ...(payment
      ? {
          '{deposit}': String(payment.deposit),
          '{method}': payment.method,
          '{phone}': nbsp(payment.phone),
          '{holder}': payment.holder ? HOLDER[locale as Locale](payment.holder) : '',
        }
      : {}),
  }
  const fill = (text: string) => Object.entries(values).reduce((t, [token, value]) => t.split(token).join(value), text)
  const mailto = `mailto:${ID.email}${page.emailSubject ? `?subject=${encodeURIComponent(page.emailSubject)}` : ''}`

  // {email} devient un lien cliquable vers l'adresse de l'entreprise.
  const fillBlock = (block: PortableBlock): PortableBlock => {
    if (block._type !== 'block' || !block.children) return block
    const children: NonNullable<PortableBlock['children']> = []
    for (const child of block.children) {
      const parts = fill(child.text || '').split('{email}')
      parts.forEach((part, i) => {
        if (i > 0) children.push({ ...child, _key: `${child._key}-mail${i}`, text: ID.email, marks: [...(child.marks || []), 'companyEmail'] })
        if (part) children.push({ ...child, _key: `${child._key}-${i}`, text: part })
      })
    }
    return { ...block, children, markDefs: [...(block.markDefs || []), { _key: 'companyEmail', _type: 'link', href: mailto }] }
  }

  return {
    ...page,
    identity: identityLines(ID)[locale as Locale],
    intro: page.intro && fill(page.intro).split('{email}').join(ID.email),
    sections: (page.sections || [])
      .filter((s) => s.showWhen !== 'deposit' || (payment?.deposit ?? 0) > 0)
      .map((s) => ({ ...s, title: fill(s.title), body: (s.body || []).map(fillBlock) })),
  }
}
