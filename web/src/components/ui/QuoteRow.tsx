import type { ReactNode } from 'react'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { FromPriceTag, type FromPriceValue, type PriceText } from '@/components/ui/FromPrice'

type Props = {
  locale: string
  /** Couleurs des icônes selon le fond (voir ContactMeButtons). */
  tone?: 'dark' | 'light' | 'hero' | 'solid'
  /** Hauteur des icônes = hauteur du bouton de devis : lg 48 px (btn-accent), md 44 px (btn-ink), sm 40 px (boutons réduits). */
  size?: 'sm' | 'md' | 'lg'
  className?: string
  /** Prix estimatif collé au bouton : celui d'un circuit précis ; sans valeur, le prix « dès » du site ; null = aucun. */
  price?: FromPriceValue
  /** Texte libre de la case prix (ex. tarif journalier d'un véhicule), à la place du prix « dès » */
  priceText?: PriceText | null
  /** Lien de la case prix (demande de devis avec l'estimation) ; par défaut /contact?devis=1 */
  priceHref?: string
  /** Le bouton « Demander un devis » : lui donner `min-w-0 flex-1 sm:flex-initial` pour qu'il remplisse la ligne en mobile. */
  children: ReactNode
}

/**
 * Règle d'or : « Appelez-moi » et « Écrivez-moi » (icônes rondes) précèdent toujours « Réserver mon voyage »,
 * avec le prix estimatif juste à côté du bouton (« Dès 1 752 € », 23/12/2026).
 * Tout reste sur une seule ligne, à la même hauteur, sur tous les appareils.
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

export function QuoteRow({ locale, tone = 'dark', size = 'lg', className = '', price, priceText, priceHref, children }: Props) {
  return (
    <div className={`flex w-full min-w-0 flex-nowrap items-center gap-2 sm:w-auto ${BUTTON_HEIGHT[size]} ${BUTTON_FIT} ${className}`}>
      <ContactMeButtons locale={locale} tone={tone} compact size={size} channels={['call', 'mail']} className="shrink-0 flex-nowrap" />
      <FromPriceTag price={price} tone={tone} size={size} custom={priceText} href={priceHref} />
      {children}
    </div>
  )
}
