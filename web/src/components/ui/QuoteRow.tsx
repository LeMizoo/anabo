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
  /** Montant lu dans l'infobulle de la case « Estimated price » : celui d'un circuit précis ; sans valeur, le prix « dès » du site ; null = pas de case. */
  price?: FromPriceValue
  /** Véhicule : son tarif, dans l'infobulle de la case */
  priceText?: PriceText | null
  /** Lien de la case prix (demande de devis avec l'estimation) ; par défaut /contact?devis=1 */
  priceHref?: string
  /** Barre fixe du bas : jamais sur deux lignes */
  bar?: boolean
  /** Le bouton « Demander un devis » : lui donner `min-w-0 flex-1 sm:flex-initial` pour qu'il remplisse la ligne en mobile. */
  children: ReactNode
}

/**
 * Règle d'or : « WhatsApp me » et « Écrivez-moi » (icônes rondes) précèdent toujours « Réserver mon voyage »,
 * avec la case « Estimated price » juste à côté du bouton (29/12/2026).
 * Tout reste sur une seule ligne, à la même hauteur ; sur téléphone, ou si la place manque, le bouton de réservation passe
 * dessous, entier et lisible (29/12/2026). Exception : les barres fixes du bas (bar).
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
// Téléphone (moins de 480 px) : icônes et « Estimated price » sur la première ligne, réservation en dessous (29/12/2026)
const NARROW =
  'flex-wrap [@media(max-width:479px)]:[&>[data-testid=from-price]]:flex-1 [@media(max-width:479px)]:[&>[data-testid=from-price]>span]:!w-auto [@media(max-width:479px)]:[&>[data-testid=from-price]+*]:!basis-full'
// Barre fixe du bas : toujours une ligne (le mini Vonjy est juste au-dessus) ; très petit téléphone : l'e-mail reste dans le menu flottant
const BAR = 'flex-nowrap [@media(max-width:369px)]:[&>:first-child>:last-child]:hidden'

export function QuoteRow({ locale, tone = 'dark', size = 'lg', className = '', price, priceText, priceHref, bar = false, children }: Props) {
  return (
    <div className={`flex w-full min-w-0 items-center gap-2 sm:w-auto ${BUTTON_HEIGHT[size]} ${BUTTON_FIT} ${bar ? BAR : NARROW} ${className}`}>
      <ContactMeButtons locale={locale} tone={tone} compact size={size} channels={['whatsapp', 'mail']} className="shrink-0 flex-nowrap" />
      <FromPriceTag price={price} size={size} custom={priceText} href={priceHref} />
      {children}
    </div>
  )
}
