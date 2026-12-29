import type { ComponentType } from 'react'
import { Mail, MessageCircle } from 'lucide-react'
import { WHATSAPP_COLORS, WhatsAppIcon } from './WhatsAppIcon'
import { OFFICIAL_CONTACT, whatsappHref } from '@/lib/contact'
import { useCopy } from '@/lib/use-copy'

type Tone = 'dark' | 'light' | 'hero' | 'solid'
type IconSize = 'sm' | 'md' | 'lg'

/** Hauteur des boutons ronds : la même que le bouton de devis voisin (btn-accent 48 px, btn-ink 44 px, barres 40 px). */
const ICON_SIZES: Record<IconSize, string> = { sm: 'h-10 w-10', md: 'h-11 w-11', lg: 'h-12 w-12' }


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
  /** Boutons à afficher ; ['whatsapp', 'mail'] : « WhatsApp me » (à la place d'« Appelez-moi », 29/12/2026) et « Écrivez-moi ». */
  channels?: ('whatsapp' | 'mail')[]
  className?: string
}

/**
 * « Contactez-moi » (WhatsApp de la plateforme) et « Écrivez-moi » (e-mail de Vonjy), à placer à côté des boutons d'action.
 * C'est Vonjy qui parle : libellés à la première personne, dans les trois langues.
 */
export function ContactMeButtons({ tone = 'dark', existingHrefs = [], compact = false, size = 'sm', only, channels, className = '' }: Props) {
  const l = useCopy('contactMe')
  const existing = existingHrefs.filter(Boolean).map((href) => String(href).toLowerCase())
  const hasWhatsApp = existing.some((href) => href.includes('wa.me') || href.includes('whatsapp'))
  const hasMail = existing.some((href) => href.startsWith('mailto:'))

  const whatsapp = `${whatsappHref(OFFICIAL_CONTACT.whatsapp)}?text=${encodeURIComponent(l.hello)}`
  const mail = `mailto:${OFFICIAL_CONTACT.driverGuideEmail}?subject=${encodeURIComponent(l.subject)}`
  const items = (
    [
      !hasWhatsApp && only !== 'mail' && { key: 'whatsapp', href: whatsapp, label: channels ? l.whatsapp : l.contact, Icon: channels ? WhatsAppIcon : MessageCircle, external: true },
      !hasMail && only !== 'whatsapp' && { key: 'mail', href: mail, label: l.mail, Icon: Mail, external: false },
    ].filter(Boolean) as { key: 'whatsapp' | 'mail'; href: string; label: string; Icon: ComponentType<{ className?: string; 'aria-hidden'?: 'true' }>; external: boolean }[]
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
          } ${key === 'whatsapp' && channels ? `border-transparent ${WHATSAPP_COLORS}` : TONES[tone]}`}
        >
          <Icon className={`shrink-0 ${key === 'whatsapp' && channels ? 'h-5 w-5' : 'h-4 w-4'}`} aria-hidden="true" />
          {!compact && <span>{label}</span>}
        </a>
      ))}
    </div>
  )
}
