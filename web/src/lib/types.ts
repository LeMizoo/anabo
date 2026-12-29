export interface SiteTypography {
  globalHeadingFont?: string
  globalHeadingWeight?: string
  globalBodyFont?: string
}

export type BrandTextColor = 'navy' | 'gold' | 'charcoal' | 'white'

export type HomeIntroTexts = {
  heroBadge?: string
  eyebrow?: string
  title?: string
  text?: string
  linkLabel?: string
  photoAlt?: string
  highlight1?: string
  highlight2?: string
  profileLinkLabel?: string
}

/** Présentation de Vonjy (accueil), réglée dans Paramètres du site > Accueil – Vonjy. */
export type HomeIntro = {
  photo?: { asset?: { url?: string; metadata?: { dimensions?: { width: number; height: number } } }; hotspot?: { x: number; y: number } }
  fr?: HomeIntroTexts
  en?: HomeIntroTexts
  it?: HomeIntroTexts
}

export interface SiteSettings {
  _id: string
  /** Menus de l'en-tête et du pied de page (Paramètres du site > Menus). */
  menus?: import('./menus').MenusSettings
  showOffers?: boolean
  homeIntro?: HomeIntro
  logo?: SanityImage
  siteName?: string
  tagline?: string
  description?: string
  localized?: {
    en?: { siteName?: string; tagline?: string; description?: string }
    fr?: { siteName?: string; tagline?: string; description?: string }
    it?: { siteName?: string; tagline?: string; description?: string }
  }
  typography?: SiteTypography
  header?: {
    showLogo?: boolean
    logoHeight?: number
    logoOpacity?: number
    sticky?: boolean
    showNavigation?: boolean
    showThemeToggle?: boolean
    showLanguageSwitcher?: boolean
  }
  footer?: {
    showTagline?: boolean
    showDescription?: boolean
    showNavigation?: boolean
    showContact?: boolean
    showSocialLinks?: boolean
  }
  contactEmail?: string
  contactPhone?: string
  whatsappNumber?: string
  /** Vonjy, chauffeur-guide : nom et e-mail direct */
  driverGuideName?: string
  driverGuideEmail?: string
  showFloatingWhatsapp?: boolean
  address?: string
  socialLinks?: { platform?: string; url?: string }[]
  discoverVideos?: DiscoverVideo[]
}

export interface SanityImage {
  _id?: string
  asset?: {
    _id?: string
    url?: string
    metadata?: { dimensions?: { width?: number; height?: number } }
    [key: string]: unknown
  }
  alt?: string
  presentation?: ImagePresentation
  [key: string]: unknown
}

export type LocalizedVideoText = Partial<Record<'fr' | 'en' | 'it', string>>

export interface SanityVideoFile {
  asset?: {
    url?: string
    mimeType?: string
    originalFilename?: string
  }
}

export interface DiscoverVideo {
  _key?: string
  title?: LocalizedVideoText
  description?: LocalizedVideoText
  video?: SanityVideoFile
  poster?: SanityImage
  active?: boolean
}

export interface ImagePresentation {
  rotation?: '-10' | '-5' | '0' | '5' | '10'
  border?: 'none' | 'light' | 'dark' | 'accent'
  radius?: 'none' | 'sm' | 'md' | 'lg' | 'full'
  shadow?: 'none' | 'sm' | 'md' | 'lg'
  fit?: 'cover' | 'contain'
  position?: 'center' | 'top' | 'right' | 'bottom' | 'left'
}

export interface PageCta {
  label?: string
  link?: string
}

// Réglages communs
export interface BlockSettings {
  anchorId?: string
  background?: 'white' | 'cream' | 'navy'
  spacing?: 'sm' | 'md' | 'lg'
  contentWidth?: 'standard' | 'wide' | 'full'
  /** Nombre de colonnes des blocs en grille (vide = disposition d'origine). */
  columns?: '1' | '2' | '3' | '4'
  /** Bouton « Estimated price » ajouté sous la section (dans la rangée de boutons d'une bannière) ; vide ou none = aucun */
  estimateButton?: 'none' | 'left' | 'center' | 'right'
  hidden?: boolean
}

export interface PuzzleItem {
  _key: string
  image?: SanityImage
  size?: 'small' | 'wide' | 'tall' | 'large'
  overlap?: 'none' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
  /** Inclinaison du tirage dans le collage (vide = automatique) */
  tilt?: 'auto' | 'none' | 'left' | 'right' | 'strong-left' | 'strong-right'
  pixelation?: 'none' | 'low' | 'medium' | 'high'
  overlay?: 'none' | 'dark' | 'light' | 'accent'
  caption?: string
}

export interface PuzzleGalleryBlock {
  _type: 'puzzleGalleryBlock'
  title?: string
  description?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  layout?: 'balanced' | 'manual'
  items?: PuzzleItem[]
  settings?: BlockSettings
}

export interface AlternatingBlock {
  _type: 'alternatingBlock'
  title?: string
  titleColor?: BrandTextColor
  subtitle?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  titleFont?: string
  titleSize?: string
  titleWeight?: string
  subtitleWeight?: string
  content?: unknown[]
  image?: SanityImage
  images?: (SanityImage & { _key?: string })[]
  floatingImages?: {
    _key: string
    image: SanityImage
    size: 'sm' | 'md' | 'lg'
    position:
      | 'top-left'
      | 'top-right'
      | 'center-left'
      | 'center-right'
      | 'bottom-left'
      | 'bottom-right'
  }[]
  imagePosition?: 'left' | 'right'
  imageSize?: 'sm' | 'md' | 'lg'
  contentVerticalAlignment?: 'top' | 'center' | 'bottom'
  backgroundColor?: 'white' | 'cream'
  settings?: BlockSettings
}

export interface CardsBlock {
  _type: 'cardsBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  description?: string
  cards?: {
    _key: string
    title?: string
    titleFont?: string
    titleWeight?: string
    titleColor?: BrandTextColor
    titleSize?: string
    description?: string
    image?: SanityImage
    cta?: PageCta
  }[]
  columns?: '2' | '3' | '4'
  imagePosition?: 'top' | 'bottom'
  textAlignment?: 'left' | 'center' | 'right'
  cardStyle?: 'simple' | 'bordered' | 'shadow'
  backgroundColor?: 'white' | 'cream' | 'navy'
  settings?: BlockSettings
}

export interface FeaturesBlock {
  _type: 'featuresBlock'
  title?: string
  titleFont?: string
  titleColor?: BrandTextColor
  titleSize?: string
  titleWeight?: string
  content?: string
  features?: {
    _key: string
    title: string
    description: string
    icon?: string
  }[]
  settings?: BlockSettings
}

export interface CommitmentsBlock {
  _type: 'commitmentsBlock'
  title?: string
  titleFont?: string
  titleColor?: BrandTextColor
  titleWeight?: string
  subtitle?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  sections?: {
    _key: string
    title: string
    items?: {
      _key: string
      label: string
      text: string
    }[]
  }[]
  settings?: BlockSettings
}

export interface HeroBlock {
  _type: 'heroBlock'
  title: string
  /** Badge du hero de l'accueil (« Local & experienced. »). */
  badge?: string
  eyebrow?: string
  subtitle?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  backgroundImage?: SanityImage
  backgroundImagePosition?: string
  backgroundImageFit?: 'cover' | 'contain'
  backgroundImageMotion?: 'none' | 'pan-left' | 'pan-right' | 'pan-up' | 'pan-down' | 'ken-burns'
  backgroundImageMotionDuration?: number
  contentAnimation?: 'none' | 'fade-in' | 'fade-up' | 'slide-left' | 'slide-right'
  height?: 'compact' | 'standard' | 'tall' | 'screen'
  overlay?: boolean
  overlayOpacity?: number
  alignment?: 'left' | 'center' | 'right'
  ctaPrimary?: PageCta
  ctaSecondary?: PageCta
  settings?: BlockSettings
}

export interface TextMediaBlock {
  _type: 'textMediaBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  content?: unknown[]
  image?: SanityImage
  imageSize?: 'sm' | 'md' | 'lg'
  imagePosition?: 'left' | 'right' | 'top' | 'bottom'
  cta?: PageCta
  settings?: BlockSettings
}

export interface CtaBlock {
  _type: 'ctaBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  description?: string
  buttonLabel?: string
  buttonLink?: string
  variant?: 'primary' | 'secondary'
  settings?: BlockSettings
}

export interface ContactFormBlock {
  _type: 'contactFormBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  description?: string
  formType?: 'contact' | 'quote' | 'both'
  showWhatsapp?: boolean
  settings?: BlockSettings
}

export interface CustomQuoteOption {
  _key: string
  value: string
  title: string
  description?: string
  image?: SanityImage
}

export interface CustomQuoteBlock {
  _type: 'customQuoteBlock'
  title: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  description?: string
  regionHeading?: string
  regions?: CustomQuoteOption[]
  experienceHeading?: string
  experiences?: CustomQuoteOption[]
  vehicleHeading?: string
  vehicles?: CustomQuoteOption[]
  submitLabel?: string
  settings?: BlockSettings
}

export interface Slider3DSlide {
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  subtitle?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  alt?: string
  linkLabel?: string
  linkUrl?: string
  imageUrl?: string
  imagePresentation?: ImagePresentation
  imagePosition?: string
  imageFit?: 'cover' | 'contain'
}

export interface Slider3DBlock {
  _type: 'slider3dBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  autoplay?: boolean
  interval?: number
  slides?: Slider3DSlide[]
  settings?: BlockSettings
}

export interface TestimonialBlock {
  _type: 'testimonialBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  layout?: 'carousel' | 'grid'
  testimonials?: {
    _id: string
    authorName: string
    authorCountry?: string
    authorPhoto?: SanityImage
    testimonialImage?: SanityImage
    content: string
    rating?: number
  }[]
  settings?: BlockSettings
}

export interface GalleryBlock {
  _type: 'galleryBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  images?: (SanityImage & { _key?: string; caption?: string })[]
  settings?: BlockSettings
}

export interface ImageBlock {
  _type: 'imageBlock'
  image?: SanityImage
  scale?: '25' | '50' | '75' | '100'
  crop?: 'original' | 'square' | 'landscape' | 'portrait'
  settings?: BlockSettings
}

export interface VideoBlock {
  _type: 'videoBlock'
  title?: string
  description?: string
  video?: SanityVideoFile
  poster?: SanityImage
  settings?: BlockSettings
}

export interface ImageMarqueeBlock {
  _type: 'imageMarqueeBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  images?: (SanityImage & { _key?: string })[]
  duration?: number
  settings?: BlockSettings
}

export interface HeadingBlock {
  _type: 'headingBlock'
  title?: string
  subtitle?: string
  titleFont?: string
  titleColor?: BrandTextColor
  titleSize?: string
  titleWeight?: string
  subtitleFont?: string
  subtitleColor?: BrandTextColor
  subtitleSize?: string
  subtitleWeight?: string
  alignment?: 'left' | 'center' | 'right'
  settings?: BlockSettings
}

export interface FaqBlock {
  _type: 'faqBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  items?: {
    _key: string
    question: string
    answer?: unknown[]
  }[]
  settings?: BlockSettings
}

export interface TripadvisorBlock {
  _type: 'tripadvisorBlock'
  title?: string
  titleFont?: string
  titleWeight?: string
  titleColor?: BrandTextColor
  titleSize?: string
  showBadge?: boolean
  showCarousel?: boolean
  reviewLimit?: number
  settings?: BlockSettings
}

// PageModule complet
/** Bloc « Présentation de Vonjy » de la page Accueil. */
export type VonjyIntroBlock = HomeIntroTexts & {
  _type: 'vonjyIntroBlock'
  _key?: string
  photo?: HomeIntro['photo']
  settings?: BlockSettings
}

/** Bloc « Circuit de l'année » : sa place dans la page (le circuit se règle dans Paramètres du site > Marketing). */
export type CircuitOfYearBlock = { _type: 'circuitOfYearBlock'; _key?: string; settings?: BlockSettings }

/** Bloc « Mini-FAQ de l'accueil » : sa place dans la page. */
export type HomeFaqBlock = { _type: 'homeFaqBlock'; _key?: string; settings?: BlockSettings }

/** Bloc « Bouton Estimated price » : à placer entre deux sections. */
export type EstimateButtonBlock = { _type: 'estimateButtonBlock'; _key?: string; align?: 'left' | 'center' | 'right'; circuitSlug?: string; settings?: BlockSettings }

export type PageModule =
  | EstimateButtonBlock
  | HeroBlock
  | HomeFaqBlock
  | VonjyIntroBlock
  | CircuitOfYearBlock
  | TextMediaBlock
  | CtaBlock
  | ContactFormBlock
  | CustomQuoteBlock
  | Slider3DBlock
  | PuzzleGalleryBlock
  | AlternatingBlock
  | CardsBlock
  | FeaturesBlock
  | CommitmentsBlock
  | TestimonialBlock
  | GalleryBlock
  | ImageBlock
  | VideoBlock
  | ImageMarqueeBlock
  | HeadingBlock
  | FaqBlock
  | TripadvisorBlock
  | PromotionsBlock

/** Section « Nos offres du moment » (promotions actives : Sanity + réductions de l’Admin). */
export interface PromotionsBlock {
  _type: 'promotionsBlock'
  _key?: string
  title?: string
  description?: string
  limit?: number
  circuitSlug?: string
  settings?: BlockSettings
}

export interface PageSeo {
  metaTitle?: string
  metaDescription?: string
  keywords?: string[]
  ogImage?: SanityImage
  canonicalUrl?: string
  noIndex?: boolean
}

export type PageLanguage = 'fr' | 'en' | 'it'

export interface Page {
  _id: string
  title: string
  slug?: string
  language?: PageLanguage
  translationGroup?: string
  pageType?: string
  excerpt?: string
  cardTagline?: string
  cardSummary?: string
  featuredImage?: SanityImage
  routeStops?: string[]
  totalDistanceKm?: number
  seo?: PageSeo
  modules?: PageModule[]
}

export interface HomePage {
  _id: string
  title: string
  slug?: string
  language?: PageLanguage
  translationGroup?: string
  pageType?: string
  excerpt?: string
  featuredImage?: SanityImage
  routeStops?: string[]
  modules?: PageModule[]
}

export interface Testimonial {
  _id: string
  authorName: string
  authorCountry?: string
  authorPhoto?: SanityImage
  content: string
  rating?: number
  source?: string
  date?: string
  featured?: boolean
}

export interface Circuit {
  slug: string
  title: string
  totalDistanceKm?: number
  stopDays?: {
    place?: string
    days: number
  }[]
  /** Photos du circuit (galerie, sinon image du hero) */
  slides?: { url: string; alt: string }[] | { url: string; alt: string } | null
  /** Étapes du parcours saisies dans Sanity */
  routeStops?: string[] | null
  /** Codes des véhicules adaptés (circuitInfo.vehicles), vide = tous */
  vehicles?: string[] | null
}
