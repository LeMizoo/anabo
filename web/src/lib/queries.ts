// web/src/lib/queries.ts

export const siteSettingsQuery = `
  *[_type == "siteSettings"][0]{
    _id,
    logo{ ..., asset->{url, metadata{dimensions}}, alt },
    siteName,
    tagline,
    description,
    localized{
      en{siteName, tagline, description},
      fr{siteName, tagline, description},
      it{siteName, tagline, description}
    },
    homeIntro{
      photo{ asset->{url, metadata{dimensions}}, hotspot },
      fr{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel},
      en{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel},
      it{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel}
    },
    typography {
      globalHeadingFont,
      globalHeadingWeight,
      globalBodyFont
    },
    header {
      showLogo,
      logoHeight,
      logoOpacity,
      sticky,
      showNavigation,
      showThemeToggle,
      showLanguageSwitcher
    },
    footer {
      showTagline,
      showDescription,
      showNavigation,
      showContact,
      showSocialLinks
    },
    contactEmail,
    contactPhone,
    whatsappNumber,
    driverGuideName,
    driverGuideEmail,
    showFloatingWhatsapp,
    address,
    showOffers,
    menus{
      header[]{href, label, hidden},
      footer[]{href, label, hidden},
      legal[]{href, label, hidden}
    },
    socialLinks[]{
      platform,
      url
    },
    discoverVideos[active != false]{
      _key,
      title{fr, en, it},
      description{fr, en, it},
      video{asset->{url, mimeType, originalFilename}},
      poster{..., asset->{url, metadata{dimensions}}, alt},
      active
    }
  }
`

export const discoverVideosQuery = `
  *[_type == "siteSettings"][0].discoverVideos[active != false]{
    _key,
    title{fr, en, it},
    description{fr, en, it},
    video{asset->{url, mimeType, originalFilename}},
    poster{..., asset->{url, metadata{dimensions}}, alt},
    active
  }
`

const pageModulesProjection = `
  _type,
  settings,
  _type == "estimateButtonBlock" => { align, circuitSlug },
  _type == "heroBlock" => {
    eyebrow,
    title,
    subtitle,
    badge,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    subtitleFont,
    subtitleColor,
    subtitleSize,
    backgroundImage{ ..., asset->, alt, presentation },
    backgroundImagePosition,
    backgroundImageFit,
    backgroundImageMotion,
    backgroundImageMotionDuration,
    contentAnimation,
    height,
    overlay,
    overlayOpacity,
    alignment,
    ctaPrimary{ label, link },
    ctaSecondary{ label, link }
  },
  _type == "vonjyIntroBlock" => {
    photo{ asset->{url, metadata{dimensions}}, hotspot },
    photoAlt,
    eyebrow,
    title,
    text,
    highlight1,
    highlight2,
    profileLinkLabel,
    linkLabel
  },
  _type == "textMediaBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    content,
    image{ ..., asset->, alt, presentation },
    imagePosition,
    imageSize,
    cta{ label, link }
  },
  _type == "ctaBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    description,
    buttonLabel,
    buttonLink,
    variant
  },
  _type == "contactFormBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    description,
    formType,
    showWhatsapp
  },
  _type == "customQuoteBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    description,
    regionHeading,
    regions[]{ _key, value, title, description, image{ ..., asset->, alt } },
    experienceHeading,
    experiences[]{ _key, value, title, description, image{ ..., asset->, alt } },
    vehicleHeading,
    vehicles[]{ _key, value, title, description, image{ ..., asset->, alt } },
    submitLabel
  },
  _type == "slider3dBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    autoplay,
    interval,
    slides[]{
      title,
      titleFont,
      titleWeight,
      titleColor,
      titleSize,
      subtitle,
      subtitleFont,
      subtitleColor,
      subtitleSize,
      alt,
      linkLabel,
      linkUrl,
      "imageUrl": image.asset->url,
      "imagePresentation": image.presentation,
      imagePosition,
      imageFit
    }
  },
  _type == "alternatingBlock" => {
    title,
    subtitle,
    titleFont,
    titleColor,
    titleSize,
    titleWeight,
    subtitleFont,
    subtitleColor,
    subtitleSize,
    subtitleWeight,
    content,
    imagePosition,
    imageSize,
    contentVerticalAlignment,
    backgroundColor,
    image{ ..., asset->, alt, presentation },
    images[]{ ..., asset->, alt, presentation },
    floatingImages[]{
      _key,
      size,
      position,
      image{ ..., asset->, alt, presentation }
    }
  },
  _type == "cardsBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    description,
    columns,
    imagePosition,
    textAlignment,
    cardStyle,
    backgroundColor,
    cards[]{
      _key,
      title,
      titleFont,
      titleWeight,
      titleColor,
      titleSize,
      description,
      image{ ..., asset->, alt, presentation },
      cta{ label, link }
    }
  },
  _type == "puzzleGalleryBlock" => {
    title,
    description,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    layout,
    items[]{
      _key,
      caption,
      size,
      overlap,
      tilt,
      pixelation,
      overlay,
      image{ ..., asset->, alt, presentation }
    }
  },
  _type == "featuresBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    content,
    features[]{ _key, title, description, icon }
  },
  _type == "commitmentsBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    subtitle,
    subtitleFont,
    subtitleColor,
    subtitleSize,
    sections[]{
      _key,
      title,
      items[]{ _key, label, text }
    }
  },
  _type == "galleryBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    images[]{ ..., asset->, alt, caption, presentation }
  },
  _type == "imageBlock" => {
    image{ ..., asset->{_id, url, metadata{dimensions}}, alt, presentation },
    scale,
    crop
  },
  _type == "videoBlock" => {
    title,
    description,
    video{asset->{url, mimeType, originalFilename}},
    poster{..., asset->{url, metadata{dimensions}}, alt}
  },
  _type == "imageMarqueeBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    duration,
    images[]{ ..., asset->, alt, presentation }
  },
  _type == "headingBlock" => {
    title,
    subtitle,
    titleFont,
    titleColor,
    titleSize,
    titleWeight,
    subtitleFont,
    subtitleColor,
    subtitleSize,
    subtitleWeight,
    alignment
  },
  _type == "testimonialBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    layout,
    testimonials[]->{
      _id,
      authorName,
      authorCountry,
      authorPhoto{ ..., asset->, alt },
      testimonialImage{ ..., asset->, alt },
      content,
      rating
    }
  },
  _type == "faqBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    items[]{ _key, question, answer }
  },
  _type == "tripadvisorBlock" => {
    title,
    titleFont,
    titleWeight,
    titleColor,
    titleSize,
    showBadge,
    showCarousel,
    reviewLimit
  },
  _type == "promotionsBlock" => {
    title,
    description,
    limit,
    circuitSlug
  }
`

export const homePageQuery = `
  *[_type == "page" && pageType == "home" && language == $locale][0]{
    _id,
    title,
    "slug": slug.current,
    language,
    translationGroup,
    pageType,
    excerpt,
    routeStops,
    featuredImage{ ..., asset->, alt },
    modules[]{
      ${pageModulesProjection}
    }
  }
`

export const pageBySlugQuery = `
  *[_type == "page" && slug.current == $slug && language == $locale && pageType != "home"][0]{
    _id,
    title,
    "slug": slug.current,
    language,
    translationGroup,
    pageType,
    excerpt,
    routeStops,
    totalDistanceKm,
    featuredImage{ ..., asset->, alt },
    seo{
      metaTitle,
      metaDescription,
      keywords,
      ogImage{ ..., asset->, alt },
      canonicalUrl,
      noIndex
    },
    modules[]{
      ${pageModulesProjection}
    }
  }
`

export const featuredTestimonialQuery = `
  *[_type == "testimonial" && featured == true][0]{
    _id,
    authorName,
    authorCountry,
    authorPhoto{ ..., asset-> },
    content,
    rating,
    source,
    date,
    featured
  }
`

export const tourIdeasQuery = `
  *[_type == "page" && (pageType == "circuit" || pageType == "custom-trip") && language == $locale] | order(pageType desc, title asc) {
    _id,
    title,
    "slug": slug.current,
    pageType,
    excerpt,
    cardTagline,
    cardSummary,
    routeStops,
    totalDistanceKm,
    featuredImage{ ..., asset->, alt },
    // Diaporama des cartes : photos de la galerie « Photos du circuit »
    "gallery": modules[_type == "galleryBlock"][0].images[0...12]{ ..., asset->, alt }
  }
`

// Circuits proposés dans le formulaire de devis (le sur-mesure est déjà l'option par défaut).
export const circuitsQuery = `
  *[_type == "page" && pageType == "circuit" && language == $locale && !(_id in path("drafts.**"))] | order(title asc) {
    "slug": slug.current,
    title,
    totalDistanceKm,
    // Étapes saisies dans Sanity (sinon parcours connu du site, voir lib/tour-routes.ts)
    routeStops,
    // Véhicules adaptés aux routes du circuit (Sanity, fiche Circuits du circuit), vide = tous
    "vehicles": *[_type == "circuitInfo" && slug == ^.slug.current && !(_id in path("drafts.**"))][0].vehicles,
    stopDays[] {
      place,
      days
    },
    // Photos pour les cartes « Circuits à combiner » (galerie du circuit, sinon image du hero)
    "slides": coalesce(
      modules[_type == "galleryBlock"][0].images[0...6]{ "url": asset->url, "alt": coalesce(alt, "") },
      modules[_type == "heroBlock"][0].backgroundImage{ "url": asset->url, "alt": "" }
    )
  }
`

/** Présentation de Vonjy sur l'accueil (photo + textes FR/EN/IT). */
export const homeIntroQuery = `
  *[_type == "siteSettings"][0].homeIntro{
    photo{ asset->{url, metadata{dimensions}}, hotspot },
    fr{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel},
    en{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel},
    it{heroBadge, eyebrow, title, text, linkLabel, photoAlt, highlight1, highlight2, profileLinkLabel}
  }
`
