import {
  ArrowRight,
  BookOpen,
  Car,
  Cookie,
  CreditCard,
  ExternalLink,
  FileText,
  HelpCircle,
  House,
  Images,
  Mail,
  MessageCircle,
  Phone,
  RotateCcw,
  Route,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  TreePalm,
  TriangleAlert,
  Users,
  BadgePercent,
  BadgeCheck,
  type LucideIcon,
} from 'lucide-react'
import { cn } from '@/lib/utils'

/** Pages du site (chemin sans la langue) → icône. */
const PATH_ICONS: [RegExp, LucideIcon][] = [
  [/^\/?$/, House],
  [/^\/madagascar/, TreePalm],
  [/^\/tour-ideas/, Route],
  [/^\/trip-guidelines/, BookOpen],
  [/^\/about-us/, Users],
  [/^\/chauffeur-guide/, BadgeCheck],
  [/^\/faq/, HelpCircle],
  [/^\/my-way/, ShoppingBag],
  [/^\/compte/, Users],
  [/^\/annulation/, RotateCcw],
  [/^\/privacy-policy/, ShieldCheck],
  [/^\/terms/, ScrollText],
  [/^\/disclaimer/, TriangleAlert],
  [/^\/payment-terms/, CreditCard],
  [/^\/cookie-preferences/, Cookie],
  [/^\/devis/, FileText],
  [/^\/promotions/, BadgePercent],
]

/** Mots du libellé (FR/EN/IT) → icône, quand le lien seul ne suffit pas. */
const LABEL_ICONS: [RegExp, LucideIcon][] = [
  [/devis|quote|preventiv|réserv|reserv|book/i, FileText],
  [/connaissance|about|conosc|qui sommes|chi siamo|équipe|team|squadra/i, Users],
  [/contact|écri|scriv|mail|whatsapp/i, MessageCircle],
  [/photo|image|galer/i, Images],
  [/véhicule|vehicle|veicol|voiture|tarif|rate|prezz|4x4/i, Car],
  [/circuit|tour|itinéraire|itinerar|viagg|voyage|trip|road/i, Route],
  [/faq|question|domand/i, HelpCircle],
]

const LOCALE_PREFIX = /^\/(fr|en|it)(?=\/|$|\?|#)/

/** Choisit l'icône d'un lien ou d'un bouton à partir de sa destination puis de son libellé. */
export function iconFor(href?: string | null, label?: string | null): LucideIcon {
  const target = (href || '').trim()
  if (target.startsWith('mailto:')) return Mail
  if (target.startsWith('tel:')) return Phone
  if (/wa\.me|whatsapp/i.test(target)) return MessageCircle

  if (target.startsWith('/')) {
    const path = target.replace(LOCALE_PREFIX, '').split(/[?#]/)[0] || '/'
    // Le formulaire de contact ouvert depuis un circuit = demande de devis
    if (/^\/contact/.test(path)) return /[?&]circuits?=/.test(target) ? FileText : MessageCircle
    const byPath = PATH_ICONS.find(([pattern]) => pattern.test(path))
    if (byPath) return byPath[1]
  }

  const byLabel = label ? LABEL_ICONS.find(([pattern]) => pattern.test(label)) : undefined
  if (byLabel) return byLabel[1]
  if (/^https?:\/\//.test(target)) return ExternalLink
  // Autre page interne : en pratique un circuit
  if (target.startsWith('/')) return Car
  return ArrowRight
}

/** Petite icône placée avant le libellé d'un lien ou d'un bouton. */
export function LinkIcon({
  href,
  label,
  icon,
  className,
}: {
  href?: string | null
  label?: string | null
  icon?: LucideIcon
  className?: string
}) {
  const Icon = icon || iconFor(href, label)
  return <Icon aria-hidden="true" className={cn('h-4 w-4 shrink-0', className)} />
}
