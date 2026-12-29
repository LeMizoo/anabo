import type { PageModule, Circuit } from '@/lib/types'
import type { Locale } from '@/lib/i18n'
import { BlockWrapper } from './BlockWrapper'
import { PromotionsSection } from '@/components/marketing/PromotionsSection'
import { CircuitSectionNav } from '@/components/circuit/CircuitSectionNav'
import { HeroSection } from './HeroSection'
import { TextMediaSection } from './TextMediaSection'
import { CtaSection } from './CtaSection'
import { ContactForm } from './ContactForm'
import { EstimateButton } from '@/components/ui/FromPrice'
import { CustomQuoteForm } from './CustomQuoteForm'
import { Slider3D } from './Slider3D'
import { PuzzleGallery } from './PuzzleGallery'
import { AlternatingSection } from './AlternatingSection'
import { Features } from './Features'
import { CommitmentsSection } from './CommitmentsSection'
import { TestimonialsWithClients } from './TestimonialsWithClients'
import { GallerySection } from './GallerySection'
import { ImageBlockSection } from './ImageBlockSection'
import { ImageMarquee } from './ImageMarquee'
import { HeadingSection } from './HeadingSection'
import { FaqSection } from './FaqSection'
import { JotformWidget } from './JotformWidget'
import { CardsSection } from './CardsSection'
import { VideoBlockSection } from './VideoBlockSection'
import { getCatalog } from '@/lib/content'
import { classicSlugs } from '@/lib/tour-groups'
import { getActivePromotions } from '@/lib/marketing'
import { VonjyIntroduction } from '@/components/home/VonjyIntroduction'
import { CircuitOfYearSection } from '@/components/marketing/CircuitOfYearSection'
import { HomeFaqSection } from '@/components/home/HomeFaqSection'
import { HomeHero } from '@/components/home/HomeHero'

type Props = {
  modules?: PageModule[] | null
  circuits?: Circuit[]
  globalHeadingFont?: string
  globalHeadingWeight?: string
  locale: Locale
  sectionLinks?: boolean
  /** Bouton ajouté aux sections de texte qui n'en ont pas */
  sectionCta?: { label: string; link: string }
  /** Page Accueil : le bloc Hero prend la grande bannière de l'accueil, à sa place dans la page (déplaçable dans Studio). */
  homeHero?: { badge?: string }
  /** Page d'un circuit : circuit déjà choisi quand on ouvre l'estimation */
  circuitSlug?: string
}

function makeSectionId(title: string, index: number) {
  const slug = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return `section-${slug || 'content'}-${index + 1}`
}

function isNavigableModule(module: PageModule): module is PageModule & { title: string } {
  return (
    'title' in module &&
    typeof module.title === 'string' &&
    module.title.length > 0 &&
    module._type !== 'heroBlock' &&
    module._type !== 'ctaBlock' &&
    !module.settings?.hidden
  )
}

export async function PageRenderer({ modules, circuits = [], globalHeadingFont, globalHeadingWeight, locale, sectionLinks = false, sectionCta, homeHero, circuitSlug }: Props) {
  const catalog = await getCatalog()
  const sourceModules = Array.isArray(modules) ? modules : []
  // Offres masquées ou aucune offre active : le bloc « Offres du moment » ne laisse pas de section vide.
  const hasOffers = sourceModules.some((module) => module._type === 'promotionsBlock') && (await getActivePromotions(locale)).length > 0
  const safeModules = sourceModules.map((module, index) => {
    if (!sectionLinks || !('title' in module) || !module.title || module._type === 'heroBlock') return module
    const settings = module.settings || {}
    return { ...module, settings: { ...settings, anchorId: settings.anchorId || makeSectionId(module.title, index) } }
  })
  const navigableModules = sectionLinks
    ? safeModules.filter(isNavigableModule)
    : []
  const sectionNavLabel = {
    fr: 'Sur cette page',
    en: 'On this page',
    it: 'In questa pagina',
  }[locale]

  return (
    <>
      {navigableModules.length >= 3 && (
        // Même barre de puces que les pages circuit : collée sous l'en-tête, section visible en avant.
        <div className="sticky top-16 z-40 sm:top-20">
          <CircuitSectionNav
            label={sectionNavLabel}
            items={navigableModules.map((module, index) => ({
              id: module.settings?.anchorId || makeSectionId(module.title, index),
              label: module.title,
            }))}
          />
        </div>
      )}
      {safeModules.map((module, index) => {
        const settings = module.settings

        if (settings?.hidden) return null

        const content = (() => {
          switch (module._type) {
            case 'heroBlock':
              if (homeHero) return <HomeHero hero={module} settings={module.settings} locale={locale} badge={module.badge || homeHero.badge} />
              return <HeroSection block={module} locale={locale} circuitSlug={circuitSlug} />
            case 'estimateButtonBlock':
              return <div className="container-custom"><EstimateButton align={module.align || 'center'} circuitSlug={module.circuitSlug?.trim() || circuitSlug} /></div>
            case 'vonjyIntroBlock': {
              const { photo, ...texts } = module
              return <VonjyIntroduction locale={locale} intro={{ photo, [locale]: texts }} />
            }
            case 'homeFaqBlock':
              return <HomeFaqSection locale={locale} />
            case 'circuitOfYearBlock':
              return <CircuitOfYearSection locale={locale} />
            case 'textMediaBlock':
              return (
                <TextMediaSection
                  block={module}
                  locale={locale}
                  globalHeadingFont={globalHeadingFont}
                  fallbackCta={sectionCta}
                />
              )
            case 'ctaBlock':
              return <CtaSection block={module} locale={locale} />
            case 'contactFormBlock':
              return <ContactForm block={module} circuits={circuits} />
            case 'customQuoteBlock':
              return <CustomQuoteForm block={module} locale={locale} circuits={circuits} />
            case 'slider3dBlock':
              return <Slider3D block={module} locale={locale} classicSlugs={classicSlugs(catalog)} escapes={catalog.escapes} groupTitles={catalog.texts.groupTitles} />
            case 'puzzleGalleryBlock':
              return <PuzzleGallery block={module} locale={locale} />
            case 'alternatingBlock':
              return <AlternatingSection block={module} locale={locale} globalHeadingFont={globalHeadingFont} globalHeadingWeight={globalHeadingWeight} />
            case 'cardsBlock':
              return <CardsSection block={module} locale={locale} globalHeadingFont={globalHeadingFont} globalHeadingWeight={globalHeadingWeight} />
            case 'featuresBlock':
              return <Features block={module} locale={locale} globalHeadingFont={globalHeadingFont} globalHeadingWeight={globalHeadingWeight} />
            case 'commitmentsBlock':
              return <CommitmentsSection block={module} locale={locale} globalHeadingFont={globalHeadingFont} globalHeadingWeight={globalHeadingWeight} />
            case 'testimonialBlock':
              return <TestimonialsWithClients block={module} locale={locale} />
            case 'galleryBlock':
              return <GallerySection block={module} locale={locale} />
            case 'imageBlock':
              return <ImageBlockSection block={module} locale={locale} />
            case 'promotionsBlock':
              if (!hasOffers) return null
              return <PromotionsSection locale={locale} title={module.title} description={module.description} limit={module.limit} circuitSlug={module.circuitSlug} columns={settings?.columns} />
            case 'videoBlock':
              return <VideoBlockSection block={module} locale={locale} />
            case 'imageMarqueeBlock':
              return <ImageMarquee block={module} locale={locale} />
            case 'headingBlock':
              return <HeadingSection block={module} locale={locale} />
            case 'faqBlock':
              return <FaqSection block={module} locale={locale} />
            case 'tripadvisorBlock':
              return (
                <JotformWidget
                  title={module.title}
                  titleFont={module.titleFont}
                  titleWeight={module.titleWeight}
                  titleColor={module.titleColor}
                  titleSize={module.titleSize}
                />
              )
            default:
              return null
          }
        })()

        if (!content) return null

        // Réglage « Bouton Estimated price » de la section (la bannière le met dans sa rangée de boutons)
        const estimate = settings?.estimateButton && settings.estimateButton !== 'none' && module._type !== 'heroBlock' && module._type !== 'estimateButtonBlock'
          ? <EstimateButton align={settings.estimateButton} circuitSlug={circuitSlug} />
          : null

        // Le Hero gère son propre plein écran et la présentation de Vonjy sa propre section : on ne les enveloppe pas
        if (module._type === 'heroBlock' || module._type === 'vonjyIntroBlock' || module._type === 'circuitOfYearBlock' || module._type === 'homeFaqBlock') {
          return (
            <div
              key={index}
              id={settings?.anchorId}
              data-block-width={settings?.contentWidth || 'standard'}
            >
              {content}
              {estimate && <div className="container-custom pb-10">{estimate}</div>}
            </div>
          )
        }

        // Rythme : un bloc texte + image sur deux passe sur fond crème (sauf fond choisi dans Studio).
        const textMediaIndex = module._type === 'textMediaBlock'
          ? safeModules.slice(0, index + 1).filter((item) => item._type === 'textMediaBlock' && !item.settings?.hidden).length
          : 0
        const banded = textMediaIndex > 0 && textMediaIndex % 2 === 0 && !settings?.background
        return (
          <BlockWrapper key={index} settings={banded ? { ...settings, background: 'cream' } : settings}>
            {content}
            {estimate && <div className="container-custom mt-8">{estimate}</div>}
          </BlockWrapper>
        )
      })}
    </>
  )
}
