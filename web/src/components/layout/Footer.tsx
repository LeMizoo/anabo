import Link from 'next/link'
import { Facebook, Instagram, Mail, MapPin, MessageCircle, Music2, Phone, Youtube } from 'lucide-react'
import { OFFICIAL_CONTACT, telHref, whatsappHref } from '@/lib/contact'
import { getLocale, getTranslations } from 'next-intl/server'
import type { SiteSettings } from '@/lib/types'
import { titleCase } from '@/lib/typography'
import { BRAND_SLOGAN, SITE_NAME } from '@/lib/site'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { TripadvisorLink } from '@/components/ui/TripadvisorLink'
import { vonjyWord } from '@/lib/tripadvisor'
import { offersEnabled } from '@/lib/marketing'

const navigation = [
  { key: 'home', href: '' },
  { key: 'madagascar', href: '/madagascar' },
  { key: 'tourIdeas', href: '/tour-ideas' },
  { key: 'promotions', href: '/promotions' },
  { key: 'tripGuidelines', href: '/trip-guidelines' },
  { key: 'aboutUs', href: '/about-us' },
  { key: 'driverGuide', href: '/chauffeur-guide' },
  { key: 'contact', href: '/contact' },
]

const socialIcons = {
  facebook: Facebook,
  instagram: Instagram,
  youtube: Youtube,
  tiktok: Music2,
}

const instagramSocialLink = {
  platform: 'instagram',
  url: 'https://www.instagram.com/madagascar_car_rental_anabo?utm_source=qr&lqvp=MW5oeDdjaWZxcGg5aw==',
}
const facebookSocialLink = {
  platform: 'facebook',
  url: 'https://www.facebook.com/share/1A4NiwiYN3/',
}

const legalLinks = [
  { key: 'cancellation', href: '/annulation' },
  { key: 'privacyPolicy', href: '/privacy-policy' },
  { key: 'terms', href: '/terms' },
  { key: 'disclaimer', href: '/disclaimer' },
  { key: 'paymentTerms', href: '/payment-terms' },
  { key: 'cookiePreferences', href: '/cookie-preferences' },
] as const

export async function Footer({ settings }: { settings?: SiteSettings | null }) {
  const [t, nav, locale, showOffers] = await Promise.all([
    getTranslations('footer'),
    getTranslations('nav'),
    getLocale(),
    offersEnabled(),
  ])
  const companyEmail = settings?.contactEmail || OFFICIAL_CONTACT.companyEmail
  const phone = settings?.contactPhone || OFFICIAL_CONTACT.driverGuidePhone
  const whatsapp = settings?.whatsappNumber || OFFICIAL_CONTACT.whatsapp
  const driverEmail = settings?.driverGuideEmail || OFFICIAL_CONTACT.driverGuideEmail
  const driverName = settings?.driverGuideName || OFFICIAL_CONTACT.driverGuideName
  const driverLabel =
    locale === 'en' ? `${driverName}, local driver-guide` : locale === 'it' ? `${driverName}, autista-guida locale` : `${driverName}, chauffeur-guide local`

  const localized = settings?.localized?.[locale as 'en' | 'fr' | 'it']
  const tagline = BRAND_SLOGAN
  const description = localized?.description || settings?.description

  const footer = settings?.footer
  const configuredSocialLinks =
    settings?.socialLinks?.filter(
      (social): social is { platform: string; url: string } =>
        Boolean(social.platform && social.url),
    ) || []
  const socialLinks = [
    ...configuredSocialLinks.filter((social) => social.platform !== 'facebook'),
    ...(configuredSocialLinks.some((social) => social.platform === 'instagram')
      ? []
      : [instagramSocialLink]),
    facebookSocialLink,
  ]

  return (
    <footer className="bg-ink text-white dark:bg-gray-950">
      <div className="container-custom py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          
          {/* Slogan et description */}
          <div className="lg:col-span-2 space-y-4">
            {footer?.showTagline !== false && tagline && (
              <p className="max-w-md text-lg leading-relaxed text-white/90 dark:text-gray-300">
                {tagline}
              </p>
            )}

            {footer?.showDescription !== false && description && (
              <p className="max-w-xl text-sm leading-7 text-white/75 dark:text-gray-400">
                {description}
              </p>
            )}

            {/* Petit mot de Vonjy et ses avis Tripadvisor (18/12/2026), sur toutes les pages publiques */}
            <figure className="max-w-md border-l-2 border-accent-light/60 pl-4">
              <blockquote className="font-accent text-lg italic text-white/90 dark:text-gray-300">« {vonjyWord(locale).quote} »</blockquote>
              <figcaption className="mt-1 text-xs uppercase tracking-wider text-white/60">— {driverName}</figcaption>
              <TripadvisorLink locale={locale} className="mt-2 text-accent-light dark:text-gray-200" />
            </figure>
          </div>

          {/* Liens de navigation */}
          {footer?.showNavigation !== false && <div>
            <h2 className="eyebrow text-accent-light">
              {titleCase(t('navigation'), locale)}
            </h2>

            <nav className="mt-4 flex flex-col gap-3">
              {navigation.filter((item) => item.key !== 'promotions' || showOffers).map((item) => (
                <Link
                  key={item.key}
                  href={`/${locale}${item.href}`}
                  className="inline-flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-accent-light dark:text-gray-400 dark:hover:text-white"
                >
                  <LinkIcon href={item.href || '/'} className="h-3.5 w-3.5 opacity-70" />
                  {item.key === 'promotions' ? { fr: 'Promotions', en: 'Special offers', it: 'Promozioni' }[locale as 'fr' | 'en' | 'it'] || 'Promotions' : item.key === 'driverGuide' ? { fr: 'Votre chauffeur-guide', en: 'Your driver-guide', it: 'Il vostro autista-guida' }[locale as 'fr' | 'en' | 'it'] || 'Votre chauffeur-guide' : nav(item.key)}
                </Link>
              ))}
              <Link href={`/${locale}/faq`} className="inline-flex items-center gap-2 text-sm text-white/75 transition-colors hover:text-accent-light dark:text-gray-400 dark:hover:text-white"><LinkIcon href="/faq" className="h-3.5 w-3.5 opacity-70" />{t('faq')}</Link>
            </nav>
          </div>}

          {/* Contact */}
          {footer?.showContact !== false && <div>
            <h2 className="eyebrow text-accent-light">
              {titleCase(t('contact'), locale)}
            </h2>

            <div className="mt-4 space-y-4">
              {/* Plateforme : e-mail et WhatsApp */}
              <a href={`mailto:${companyEmail}`} className="flex items-start gap-3 text-sm text-white/75 hover:text-accent-light dark:text-gray-400 dark:hover:text-white">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{companyEmail}</span>
              </a>
              <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 text-sm text-white/75 hover:text-accent-light dark:text-gray-400 dark:hover:text-white">
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp {whatsapp}</span>
              </a>

              {/* Vonjy, chauffeur-guide : coordonnées directes */}
              <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-white/75">{driverLabel}</p>
              <a href={telHref(phone)} className="flex items-start gap-3 text-sm text-white/75 hover:text-accent-light dark:text-gray-400 dark:hover:text-white">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{phone}</span>
              </a>
              <a href={`mailto:${driverEmail}`} className="flex items-start gap-3 text-sm text-white/75 hover:text-accent-light dark:text-gray-400 dark:hover:text-white">
                <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{driverEmail}</span>
              </a>

              <div className="flex items-start gap-3 text-sm text-white/75 dark:text-gray-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{settings?.address || OFFICIAL_CONTACT.address}</span>
              </div>
            </div>
          </div>}
        </div>

        {footer?.showSocialLinks !== false && socialLinks.length > 0 ? (
          <nav aria-label={t('socialLinks')} className="mt-8 flex flex-wrap gap-3">
            {socialLinks.map((social, index) => {
              const Icon = socialIcons[social.platform as keyof typeof socialIcons]
              if (!Icon) return null

              return (
                <a
                  key={`${social.platform}-${index}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.platform}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/5 text-white/75 transition hover:border-accent-light hover:text-accent-light focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-light dark:bg-transparent dark:text-gray-300"
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </a>
              )
            })}
          </nav>
        ) : null}

        {/* Sous la ligne : liens juridiques centrés sur une ligne, puis le copyright */}
        <div className="mt-12 border-t border-white/15 pt-6">
          <nav
            aria-label={t('legal')}
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-center text-xs leading-5 text-white/75 xl:flex-nowrap xl:whitespace-nowrap dark:text-gray-400"
          >
            {legalLinks.map((link, index) => (
              <span key={link.key} className="inline-flex items-center gap-3">
                {index > 0 && <span aria-hidden="true" className="text-white/35">·</span>}
                <Link
                  href={`/${locale}${link.href}`}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-accent-light hover:underline"
                >
                  <LinkIcon href={link.href} className="h-3 w-3 opacity-70" />
                  {t(link.key)}
                </Link>
              </span>
            ))}
          </nav>

          <div className="mt-5 flex flex-col items-center gap-2 text-center text-xs uppercase tracking-[0.16em] text-white/75 sm:flex-row sm:justify-between sm:text-left dark:text-gray-500">
            <p>
              © {new Date().getFullYear()} {SITE_NAME}
            </p>

            <div className="flex items-center gap-4">
              <p>{t('country')}</p>
              {settings?.header?.showThemeToggle !== false && (
                <div className="normal-case tracking-normal">
                  <ThemeToggle />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
