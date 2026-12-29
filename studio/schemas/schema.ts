
import page from './documents/page'
import siteSettings from './documents/siteSettings'
import testimonial from './documents/testimonial'
import promotion from './documents/promotion'
import circuitInfo from './documents/circuitInfo'
import circuitTexts from './documents/circuitTexts'
import mnpPark from './documents/mnpPark'
import shortEscape from './documents/shortEscape'
import place from './documents/place'
import legalPage, { legalSection } from './documents/legalPage'
import driverProfile from './documents/driverProfile'
import menuLink from './objects/menuLink'
import siteTexts from './documents/siteTexts'
import { localizedString, localizedText } from './objects/localized'

import seoFields from './objects/seoFields'
import blockSettings from './objects/blockSettings'

import heroBlock from './objects/blocks/heroBlock'
import vonjyIntroBlock from './objects/blocks/vonjyIntroBlock'
import circuitOfYearBlock from './objects/blocks/circuitOfYearBlock'
import homeFaqBlock from './objects/blocks/homeFaqBlock'
import estimateButtonBlock from './objects/blocks/estimateButtonBlock'
import textMediaBlock from './objects/blocks/textMediaBlock'
import galleryBlock from './objects/blocks/galleryBlock'
import testimonialBlock from './objects/blocks/testimonialBlock'
import tripadvisorBlock from './objects/blocks/tripadvisorBlock'
import ctaBlock from './objects/blocks/ctaBlock'
import faqBlock from './objects/blocks/faqBlock'
import contactFormBlock from './objects/blocks/contactFormBlock'
import customQuoteBlock from './objects/blocks/customQuoteBlock'
import slider3dBlock from './objects/blocks/slider3dBlock'
import puzzleGalleryBlock from './objects/blocks/puzzleGalleryBlock'
import alternatingBlock from './objects/blocks/alternatingBlock'
import featuresBlock from './objects/blocks/featuresBlock'
import commitmentsBlock from './objects/blocks/commitmentsBlock'
import imageBlock from './objects/blocks/imageBlock'
import imageMarqueeBlock from './objects/blocks/imageMarqueeBlock'
import headingBlock from './objects/blocks/headingBlock'
import cardsBlock from './objects/blocks/cardsBlock'
import videoBlock from './objects/blocks/videoBlock'
import promotionsBlock from './objects/blocks/promotionsBlock'
import discoverVideo from './objects/discoverVideo'
import { PageBlockInput } from '../components/PageBlockInput'
import { withBlockMeta } from './blockMeta'

const pageBlockTypes = [
  heroBlock,
  vonjyIntroBlock,
  circuitOfYearBlock,
  homeFaqBlock,
  estimateButtonBlock,
  textMediaBlock,
  galleryBlock,
  testimonialBlock,
  tripadvisorBlock,
  ctaBlock,
  faqBlock,
  contactFormBlock,
  customQuoteBlock,
  slider3dBlock,
  puzzleGalleryBlock,
  alternatingBlock,
  featuresBlock,
  commitmentsBlock,
  imageBlock,
  imageMarqueeBlock,
  headingBlock,
  cardsBlock,
  videoBlock,
  promotionsBlock,
]

const withPageBlockInput = <T extends { name: string }>(schemaType: T) => ({
  ...schemaType,
  components: { input: PageBlockInput },
})

export const schemaTypes = [
  page,
  siteSettings,
  testimonial,
  promotion,
  circuitInfo,
  circuitTexts,
  mnpPark,
  shortEscape,
  place,
  legalPage,
  legalSection,
  driverProfile,
  menuLink,
  siteTexts,
  localizedString,
  localizedText,
  discoverVideo,
  seoFields,
  blockSettings,
  ...pageBlockTypes.map((type) => withPageBlockInput(withBlockMeta(type))),
]
