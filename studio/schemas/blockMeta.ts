import type { ComponentType } from 'react'
import {
  BlockContentIcon,
  BulbOutlineIcon,
  CommentIcon,
  ComposeIcon,
  DocumentTextIcon,
  EnvelopeIcon,
  HelpCircleIcon,
  ImageIcon,
  ImagesIcon,
  InlineElementIcon,
  MasterDetailIcon,
  PlayIcon,
  StarIcon,
  TagIcon,
  TextIcon,
  ThLargeIcon,
  ThListIcon,
  UlistIcon,
  UserIcon,
} from '@sanity/icons'

/**
 * Présentation des blocs de page dans Studio (21/12/2026) : nom clair, icône, famille du menu « Ajouter »
 * et aperçu dans la liste (titre, photo, « masqué »). Studio seulement : aucun effet sur le site ni sur ses requêtes.
 */
export type BlockGroup = 'top' | 'text' | 'media' | 'reviews' | 'contact'

export const BLOCK_GROUPS: { name: BlockGroup; title: string }[] = [
  { name: 'top', title: 'En-tête et titres' },
  { name: 'text', title: 'Texte et images' },
  { name: 'media', title: 'Galeries et vidéos' },
  { name: 'reviews', title: 'Avis et FAQ' },
  { name: 'contact', title: 'Contact et devis' },
]

type Meta = {
  title: string
  icon: ComponentType
  group: BlockGroup
  /** Champ du titre affiché dans la liste (sinon « title »). */
  titleField?: string
  /** Champ de la photo de l'aperçu. */
  media?: string
  /** Champ de texte de secours quand le titre est vide. */
  textField?: string
}

export const BLOCK_META: Record<string, Meta> = {
  heroBlock: { title: 'Bannière (Hero)', icon: InlineElementIcon, group: 'top', media: 'backgroundImage', textField: 'subtitle' },
  circuitOfYearBlock: { title: 'Circuit de l’année', icon: StarIcon, group: 'text' },
  vonjyIntroBlock: { title: 'Présentation de Vonjy', icon: UserIcon, group: 'text', media: 'photo', textField: 'text' },
  headingBlock: { title: 'Titre et sous-titre', icon: TextIcon, group: 'top', textField: 'subtitle' },
  textMediaBlock: { title: 'Texte + photo', icon: DocumentTextIcon, group: 'text', media: 'image', textField: 'content' },
  alternatingBlock: { title: 'Texte + photos (alterné)', icon: MasterDetailIcon, group: 'text', media: 'image', textField: 'content' },
  imageBlock: { title: 'Image seule', icon: ImageIcon, group: 'text', media: 'image', titleField: 'image.alt' },
  cardsBlock: { title: 'Cartes image + texte', icon: ThLargeIcon, group: 'text', media: 'cards.0.image', textField: 'description' },
  featuresBlock: { title: 'Points forts', icon: BulbOutlineIcon, group: 'text', textField: 'content' },
  commitmentsBlock: { title: 'Engagements (listes)', icon: UlistIcon, group: 'text', textField: 'subtitle' },
  galleryBlock: { title: 'Galerie photos', icon: ImagesIcon, group: 'media', media: 'images.0' },
  puzzleGalleryBlock: { title: 'Galerie en collage', icon: ImagesIcon, group: 'media', media: 'items.0.image', textField: 'description' },
  imageMarqueeBlock: { title: 'Bandeau de photos défilant', icon: ImagesIcon, group: 'media', media: 'images.0' },
  slider3dBlock: { title: 'Carrousel 3D', icon: ThListIcon, group: 'media', media: 'slides.0.image' },
  videoBlock: { title: 'Vidéo', icon: PlayIcon, group: 'media', media: 'poster', textField: 'description' },
  testimonialBlock: { title: 'Avis clients', icon: CommentIcon, group: 'reviews' },
  tripadvisorBlock: { title: 'Avis Tripadvisor', icon: StarIcon, group: 'reviews' },
  homeFaqBlock: { title: 'Mini-FAQ (3 questions)', icon: HelpCircleIcon, group: 'reviews' },
  faqBlock: { title: 'Questions fréquentes (FAQ)', icon: HelpCircleIcon, group: 'reviews', textField: 'items.0.question' },
  ctaBlock: { title: 'Appel à l’action (bouton)', icon: BlockContentIcon, group: 'contact', textField: 'description' },
  contactFormBlock: { title: 'Formulaire de contact', icon: EnvelopeIcon, group: 'contact', textField: 'description' },
  customQuoteBlock: { title: 'Formulaire de devis sur mesure', icon: ComposeIcon, group: 'contact', textField: 'description' },
  estimateButtonBlock: { title: 'Bouton « Estimated price »', icon: BlockContentIcon, group: 'contact', textField: 'circuitSlug' },
  promotionsBlock: { title: 'Offres du moment', icon: TagIcon, group: 'contact', textField: 'description' },
}

/** Texte brut d'une valeur d'aperçu : chaîne, ou texte enrichi (blocs Portable Text). */
function plain(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value
      .map((block) => (block && typeof block === 'object' && Array.isArray((block as { children?: unknown[] }).children)
        ? (block as { children: { text?: string }[] }).children.map((child) => child.text || '').join('')
        : ''))
      .join(' ')
  }
  return ''
}

const short = (text: string, max = 80) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

/** Ajoute nom, icône et aperçu à un type de bloc, sans toucher à ses champs. */
export function withBlockMeta<T extends { name: string; title?: string }>(schemaType: T): T {
  const meta = BLOCK_META[schemaType.name]
  if (!meta) return schemaType
  return {
    ...schemaType,
    title: meta.title,
    icon: meta.icon,
    preview: {
      select: {
        title: meta.titleField || 'title',
        text: meta.textField || 'title',
        media: meta.media || 'image',
        hidden: 'settings.hidden',
      },
      prepare({ title, text, media, hidden }: Record<string, unknown>) {
        const heading = short(plain(title)) || short(plain(text)) || meta.title
        return {
          title: hidden ? `${heading} (masqué)` : heading,
          subtitle: hidden ? `${meta.title} · masqué sur le site` : meta.title,
          media: (media as never) || meta.icon,
        }
      },
    },
  }
}

/** Menu « Ajouter un bloc » : familles, recherche et vue en grille. */
export const blockInsertMenu = {
  filter: true,
  groups: BLOCK_GROUPS.map((group) => ({ ...group, of: Object.entries(BLOCK_META).filter(([, meta]) => meta.group === group.name).map(([name]) => name) })),
  views: [{ name: 'list' as const }],
}
