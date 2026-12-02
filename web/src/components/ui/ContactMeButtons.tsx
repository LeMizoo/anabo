import { Mail, MessageCircle } from 'lucide-react'
import { OFFICIAL_CONTACT, LEGAL_IDENTITY, whatsappHref } from '@/lib/contact'

type Locale = 'fr' | 'en' | 'it'
type Tone = 'dark' | 'light' | 'hero'

const LABELS: Record<Locale, { group: string; contact: string; mail: string; hello: string; subject: string }> = {
  fr: { group: 'Entrer en contact avec moi', contact: 'Contactez-moi', mail: 'Écrivez-moi', hello: 'Bonjour Vonjy,', subject: 'Demande d’information – ANABO Roadtrip' },
  en: { group: 'Get in touch with me', contact: 'Contact me', mail: 'Mail me', hello: 'Hello Vonjy,', subject: 'Information request – ANABO Roadtrip' },
  it: { group: 'Mettiti in contatto con me', contact: 'Contattami', mail: 'Scrivimi', hello: 'Ciao Vonjy,', subject: 'Richiesta di informazioni – ANABO Roadtrip' },
}

const TONES: Record<Tone, string> = {
  // Fond clair (crème ou blanc)
  dark: 'border-ink/20 text-ink hover:border-accent hover:text-accent',
  // Fond encre ou photo sombre
  light: 'border-white/40 text-white hover:border-white hover:bg-white hover:text-ink',
  // Hero : texte sur la photo en mobile, sur le crème en grand écran
  hero: 'border-white/60 text-white backdrop-blur-sm hover:bg-white hover:text-ink lg:border-ink/20 lg:text-ink lg:backdrop-blur-none lg:hover:border-accent lg:hover:bg-transparent lg:hover:text-accent',
}

type Props = {
  locale: string
  tone?: Tone
  /** Liens des boutons voisins : un bouton menant au même endroit n'est pas répété. */
  existingHrefs?: (string | null | undefined)[]
  /** Boutons ronds sans libellé visible (barres compactes). */
  compact?: boolean
  /** N'afficher qu'un des deux boutons. */
  only?: 'whatsapp' | 'mail'
  className?: string
}

/**
 * « Contactez-moi » (WhatsApp de Vonjy) et « Écrivez-moi » (e-mail), à placer à côté des boutons d'action.
 * C'est Vonjy qui parle : libellés à la première personne, dans les trois langues.
 */
export function ContactMeButtons({ locale, tone = 'dark', existingHrefs = [], compact = false, only, className = '' }: Props) {
  const l = LABELS[(['fr', 'en', 'it'].includes(locale) ? locale : 'fr') as Locale]
  const existing = existingHrefs.filter(Boolean).map((href) => String(href).toLowerCase())
  const hasWhatsApp = existing.some((href) => href.includes('wa.me') || href.includes('whatsapp'))
  const hasMail = existing.some((href) => href.startsWith('mailto:'))

  const whatsapp = `${whatsappHref(OFFICIAL_CONTACT.whatsapp)}?text=${encodeURIComponent(l.hello)}`
  const mail = `mailto:${LEGAL_IDENTITY.email}?subject=${encodeURIComponent(l.subject)}`
  const items = [
    !hasWhatsApp && only !== 'mail' && { key: 'whatsapp', href: whatsapp, label: l.contact, Icon: MessageCircle, external: true },
    !hasMail && only !== 'whatsapp' && { key: 'mail', href: mail, label: l.mail, Icon: Mail, external: false },
  ].filter(Boolean) as { key: string; href: string; label: string; Icon: typeof Mail; external: boolean }[]

  if (items.length === 0) return null

  return (
    <div role="group" aria-label={l.group} className={`flex flex-wrap items-center gap-2 ${className}`}>
      {items.map(({ key, href, label, Icon, external }) => (
        <a
          key={key}
          href={href}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          aria-label={compact ? label : undefined}
          title={compact ? label : undefined}
          className={`inline-flex items-center justify-center gap-2 rounded-full border font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            compact ? 'h-10 w-10' : 'px-5 py-3 text-sm'
          } ${TONES[tone]}`}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && <span>{label}</span>}
        </a>
      ))}
    </div>
  )
}
