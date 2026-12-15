import type { ReactNode } from 'react'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'

type Props = {
  locale: string
  /** Couleurs des icônes selon le fond (voir ContactMeButtons). */
  tone?: 'dark' | 'light' | 'hero' | 'solid'
  /** Hauteur des icônes = hauteur du bouton de devis : lg 48 px (btn-accent), md 44 px (btn-ink), sm 40 px (boutons réduits). */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Le bouton « Demander un devis » : lui donner `min-w-0 flex-1 sm:flex-initial` pour qu'il remplisse la ligne en mobile. */
  children: ReactNode
}

/**
 * Règle d'or : « Appelez-moi » et « Écrivez-moi » (icônes rondes) précèdent toujours « Demander un devis ».
 * Les trois boutons restent sur une seule ligne, à la même hauteur, sur tous les appareils.
 */
// Le bouton de devis prend exactement la hauteur des icônes ; un libellé trop long passe sur deux lignes serrées
// au lieu d'agrandir le bouton (classes écrites en entier pour Tailwind).
const BUTTON_HEIGHT = {
  sm: '[&>:last-child]:!h-10',
  md: '[&>:last-child]:!h-11',
  lg: '[&>:last-child]:!h-12',
} as const
const BUTTON_FIT =
  '[&>:last-child]:!py-0 [&>:last-child]:text-center [&>:last-child]:leading-tight [@media(max-width:639px)]:[&>:last-child]:!px-4 [@media(max-width:639px)]:[&>:last-child]:!gap-2'

export function QuoteRow({ locale, tone = 'dark', size = 'lg', className = '', children }: Props) {
  return (
    <div className={`flex w-full min-w-0 flex-nowrap items-center gap-2 sm:w-auto ${BUTTON_HEIGHT[size]} ${BUTTON_FIT} ${className}`}>
      <ContactMeButtons locale={locale} tone={tone} compact size={size} channels={['call', 'mail']} className="shrink-0 flex-nowrap" />
      {children}
    </div>
  )
}
