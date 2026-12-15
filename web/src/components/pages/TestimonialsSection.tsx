'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Star, ChevronLeft, ChevronRight } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { getImageUrl } from '@/lib/sanity'
import { brandTextColor, titleCase, titleSizeClass, headingFont } from '@/lib/typography'
import type { Locale } from '@/lib/i18n'
import type { SanityImage } from '@/lib/types'
import { ImagePlaceholder } from './ImagePlaceholder'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { testimonialTranslation, type TestimonialTranslations } from '@/lib/testimonial-translation'

type Testimonial = {
  _id: string
  authorName: string
  authorCountry?: string
  authorPhoto?: SanityImage
  testimonialImage?: SanityImage
  content: string
  translations?: TestimonialTranslations
  rating?: number
}

type Props = {
  block: {
    title?: string
    titleFont?: string
    titleWeight?: string
    titleColor?: 'navy' | 'gold' | 'charcoal' | 'white'
    titleSize?: string
    layout?: 'carousel' | 'grid'
    testimonials?: Testimonial[]
  }
  locale: Locale
}

export function TestimonialsSection({ block, locale }: Props) {
  const translate = useTranslations('testimonials')
  const testimonials = block.testimonials || []
  const [currentIndex, setCurrentIndex] = useState(0)

  if (testimonials.length === 0) return null

  const next = () => setCurrentIndex((prev) => (prev + 1) % testimonials.length)
  const prev = () => setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length)

  const renderStars = (rating = 5) => (
    <div className="flex gap-1 mb-4">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i < rating ? 'fill-accent text-accent' : 'text-current opacity-25'}`}
        />
      ))}
    </div>
  )

  const renderAuthor = (t: Testimonial) => {
    const authorPhotoUrl = t.authorPhoto
      ? getImageUrl(t.authorPhoto, 100, 80)
      : null

    return (
      <div className="flex items-center gap-3 mt-6">
        {authorPhotoUrl ? (
          <div className="relative w-12 h-12 rounded-full overflow-hidden">
            <Image
              src={authorPhotoUrl}
              alt={t.authorName}
              fill
              className="object-cover"
            />
          </div>
        ) : (
          <div className="w-12 h-12 rounded-full bg-accent text-white flex items-center justify-center font-bold">
            {t.authorName.charAt(0)}
          </div>
        )}
        <div>
          <p className="font-semibold">{t.authorName}</p>
          {t.authorCountry && <p className="text-xs opacity-60">{t.authorCountry}</p>}
        </div>
      </div>
    )
  }

  const renderTestimonialImage = (t: Testimonial) => {
    const imageUrl = t.testimonialImage
      ? getImageUrl(t.testimonialImage, 1000, 85)
      : null
    if (!t.testimonialImage) return null

    return (
      <div className="relative mb-5 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-cream">
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={t.testimonialImage.alt || translate('photoAlt', { authorName: t.authorName })}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
          />
        ) : (
          <ImagePlaceholder locale={locale} />
        )}
      </div>
    )
  }

  // --- AFFICHAGE EN GRILLE ---
  if (block.layout === 'grid') {
    return (
      <section>
        <div className="container-custom">
          <h2
            className={`text-center text-[#13302A] mb-8 ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
            style={{ color: brandTextColor(block.titleColor) }}
          >
            <AccentTitle text={titleCase(block.title || translate('title'), locale)} />
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {testimonials.map((t) => (
              <div key={t._id} className="flex h-full flex-col rounded-[2rem] border border-ink/10 bg-white p-6 shadow-[0_24px_50px_-36px_rgba(19,48,42,0.5)] transition-all duration-300 hover:-translate-y-1 sm:p-8">
                {renderTestimonialImage(t)}
                {renderStars(t.rating)}
                <div className="flex-1">
                  <p className="font-accent text-lg italic leading-relaxed text-ink/80">&ldquo;{t.content}&rdquo;</p>
                  {(() => { const tr = testimonialTranslation(t.translations, locale, t.content); return tr ? <p lang={locale} className="mt-2 text-sm leading-relaxed text-ink/65">{tr}</p> : null })()}
                </div>
                {renderAuthor(t)}
              </div>
            ))}
          </div>
        </div>
      </section>
    )
  }

  // --- AFFICHAGE EN CAROUSEL (Par défaut) ---
  return (
    <section className="overflow-hidden">
      <div className="container-custom">
        <h2
          className={`text-center text-[#13302A] mb-8 ${headingFont(block.titleFont, block.title)} ${block.titleWeight || 'font-normal'} ${titleSizeClass(block.titleSize)}`}
          style={{ color: brandTextColor(block.titleColor) }}
        >
          <AccentTitle text={titleCase(block.title || translate('title'), locale)} />
        </h2>

        <div className="relative max-w-4xl mx-auto">
          <div className="relative flex min-h-[300px] flex-col justify-center rounded-[2rem] bg-ink p-8 text-white md:p-14">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="text-center"
              >
                {renderTestimonialImage(testimonials[currentIndex])}
                <div className="flex justify-center">{renderStars(testimonials[currentIndex].rating)}</div>
                <p className="mb-8 font-accent text-xl italic leading-relaxed text-white/90 md:text-2xl">
                  &ldquo;{testimonials[currentIndex].content}&rdquo;
                </p>
                {(() => { const tr = testimonialTranslation(testimonials[currentIndex].translations, locale, testimonials[currentIndex].content); return tr ? <p lang={locale} className="-mt-5 mb-8 text-base leading-relaxed text-white/75">{tr}</p> : null })()}
                <div className="flex justify-center">
                  {renderAuthor(testimonials[currentIndex])}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Boutons de navigation */}
          {testimonials.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute top-1/2 left-1 md:-left-12 -translate-y-1/2 rounded-full border border-ink/10 bg-white p-3 text-ink shadow-md transition-colors hover:bg-accent hover:text-white"
                aria-label={translate('previous')}
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={next}
                className="absolute top-1/2 right-1 md:-right-12 -translate-y-1/2 rounded-full border border-ink/10 bg-white p-3 text-ink shadow-md transition-colors hover:bg-accent hover:text-white"
                aria-label={translate('next')}
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>

        {/* Points de navigation */}
        {testimonials.length > 1 && (
          <div className="flex justify-center gap-2 mt-8">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${
                  i === currentIndex ? 'w-6 bg-accent' : 'bg-ink/20 hover:bg-ink/40'
                }`}
                aria-label={translate('goToTestimonial', { number: i + 1 })}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}