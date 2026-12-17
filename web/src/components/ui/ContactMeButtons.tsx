import { Mail, MessageCircle, Phone } from 'lucide-react'
import { OFFICIAL_CONTACT, telHref, whatsappHref } from '@/lib/contact'

type Locale = 'fr' | 'en' | 'it'
type Tone = 'dark' | 'light' | 'hero' | 'solid'
type IconSize = 'sm' | 'md' | 'lg'

/** Hauteur des boutons ronds : la même que le bouton de devis voisin (btn-accent 48 px, btn-ink 44 px, barres 40 px). */
const ICON_SIZES: Record<IconSize, string> = { sm: 'h-10 w-10', md: 'h-11 w-11', lg: 'h-12 w-12' }

const LABELS: Record<Locale, { group: string; contact: string; mail: string; call: string; hello: string; subject: string }> = {
  fr: { group: 'Entrer en contact avec moi', contact: 'Contactez-moi', mail: 'Écrivez-moi', call: 'Appelez-moi', hello: 'Bonjour Vonjy,', subject: 'Demande d’information – ANABO Roadtrip' },
  en: { group: 'Get in touch with me', contact: 'Contact me', mail: 'Mail me', call: 'Call me', hello: 'Hello Vonjy,', subject: 'Information request – ANABO Roadtrip' },
  it: { group: 'Mettetevi in contatto con me', contact: 'Contattatemi', mail: 'Scrivetemi', call: 'Chiamatemi', hello: 'Buongiorno Vonjy,', subject: 'Richiesta di informazioni – ANABO Roadtrip' },
}

const TONES: Record<Tone, string> = {
  // Fond clair (crème ou blanc)
  dark: 'border-ink/20 text-ink hover:border-accent hover:text-accent',
  // Fond encre ou photo sombre
  light: 'border-white/40 text-white hover:border-white hover:bg-white hover:text-ink',
  // Hero : texte sur la photo en mobile, sur le crème en grand écran
  hero: 'border-white/60 text-white backdrop-blur-sm hover:bg-white hover:text-ink lg:border-ink/20 lg:text-ink lg:backdrop-blur-none lg:hover:border-accent lg:hover:bg-transparent lg:hover:text-accent',
  // Barres flottantes (au-dessus du contenu) : fond plein
  solid: 'border-ink/10 bg-white text-ink shadow-[0_12px_28px_-12px_rgba(19,48,42,0.6)] hover:border-accent hover:text-accent',
}

type Props = {
  locale: string
  tone?: Tone
  /** Liens des boutons voisins : un bouton menant au même endroit n'est pas répété. */
  existingHrefs?: (string | null | undefined)[]
  /** Boutons ronds sans libellé visible (barres compactes). */
  compact?: boolean
  /** Taille des boutons ronds (compact) : sm 40 px (par défaut), md 44 px, lg 48 px. */
  size?: IconSize
  /** N'afficher qu'un des deux boutons. */
  only?: 'whatsapp' | 'mail'
  /** Ajoute « Appelez-moi » (téléphone de Vonjy) ; le bouton WhatsApp s'intitule alors « WhatsApp ». */
  withCall?: boolean
  /** Boutons à afficher, dans l'ordre WhatsApp, appel, e-mail (ex. ['call', 'mail'] : Appelez-moi et Écrivez-moi). */
  channels?: ('whatsapp' | 'call' | 'mail')[]
  className?: string
}

/**
 * « Contactez-moi » (WhatsApp de la plateforme) et « Écrivez-moi » (e-mail de Vonjy), à placer à côté des boutons d'action.
 * C'est Vonjy qui parle : libellés à la première personne, dans les trois langues.
 */
export function ContactMeButtons({ locale, tone = 'dark', existingHrefs = [], compact = false, size = 'sm', only, withCall = false, channels, className = '' }: Props) {
  const l = LABELS[(['fr', 'en', 'it'].includes(locale) ? locale : 'fr') as Locale]
  const existing = existingHrefs.filter(Boolean).map((href) => String(href).toLowerCase())
  const hasWhatsApp = existing.some((href) => href.includes('wa.me') || href.includes('whatsapp'))
  const hasMail = existing.some((href) => href.startsWith('mailto:'))

  const whatsapp = `${whatsappHref(OFFICIAL_CONTACT.whatsapp)}?text=${encodeURIComponent(l.hello)}`
  const mail = `mailto:${OFFICIAL_CONTACT.driverGuideEmail}?subject=${encodeURIComponent(l.subject)}`
  const showCall = channels ? channels.includes('call') : withCall
  const items = (
    [
      !hasWhatsApp && only !== 'mail' && { key: 'whatsapp', href: whatsapp, label: showCall ? 'WhatsApp' : l.contact, Icon: MessageCircle, external: true },
      showCall && !only && { key: 'call', href: telHref(OFFICIAL_CONTACT.driverGuidePhone), label: l.call, Icon: Phone, external: false },
      !hasMail && only !== 'whatsapp' && { key: 'mail', href: mail, label: l.mail, Icon: Mail, external: false },
    ].filter(Boolean) as { key: 'whatsapp' | 'call' | 'mail'; href: string; label: string; Icon: typeof Mail; external: boolean }[]
  ).filter((item) => !channels || channels.includes(item.key))

  if (items.length === 0) return null

  // Sur mobile, « Contactez-moi » et « Écrivez-moi » sont alignés côte à côte, à parts égales,
  // au-dessus du bouton d'action qui suit (voir les blocs qui les utilisent).
  const pair = !compact && items.length === 2
  return (
    <div
      role="group"
      aria-label={l.group}
      className={`${pair ? 'grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center' : 'flex flex-wrap items-center gap-2'} ${className}`}
    >
      {items.map(({ key, href, label, Icon, external }) => (
        <a
          key={key}
          href={href}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          aria-label={compact ? label : undefined}
          title={compact ? label : undefined}
          className={`inline-flex items-center justify-center gap-2 rounded-full border font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            compact ? `${ICON_SIZES[size]} shrink-0` : pair ? 'min-w-0 px-3 py-3 text-sm sm:px-5' : 'px-5 py-3 text-sm'
          } ${TONES[tone]}`}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact && <span>{label}</span>}
        </a>
      ))}
    </div>
  )
}
