'use client'

import Link from 'next/link'
import Image from 'next/image'
import { House, Menu, ShoppingBag, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import type { SiteSettings } from '@/lib/types'
import { BRAND_SLOGAN, SITE_NAME } from '@/lib/site'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { SeasonSwitcher } from '@/components/layout/SeasonSwitcher'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { resolveMenu } from '@/lib/menus'
import { BOOK_PATH } from '@/lib/book-label'


const locales = [
  { code: 'en', name: 'English', flagClass: 'fi fi-gb' },
  { code: 'fr', name: 'Français', flagClass: 'fi fi-fr' },
  { code: 'it', name: 'Italiano', flagClass: 'fi fi-it' },
]

export function Header({ settings }: { settings?: SiteSettings | null }) {
  const pathname = usePathname()
  const t = useTranslations('nav')
  const [mobileOpen, setMobileOpen] = useState(false)
  // Au défilement, le Header prend le vert forêt de la charte (comme le bloc « Un voyage pensé selon vos envies »).
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  // Menu mobile ouvert : on garde le fond clair pour la lisibilité de la liste.
  const onDark = scrolled && !mobileOpen
  const header = settings?.header
  const logoUrl = settings?.logo?.asset?.url || '/images/logo.svg'
  const logoHeight = Math.min(100, Math.max(24, header?.logoHeight ?? 48))
  const logoOpacity = Math.min(100, Math.max(0, header?.logoOpacity ?? 100)) / 100
  const dimensions = settings?.logo?.asset?.metadata?.dimensions
  const logoRatio =
    dimensions?.width && dimensions.height
      ? dimensions.width / dimensions.height
      : 372 / 374
  const logoWidth = Math.min(280, Math.max(logoHeight, logoHeight * logoRatio))
  const showLogo = header?.showLogo !== false
  const showNavigation = header?.showNavigation !== false
  const showThemeToggle = header?.showThemeToggle !== false
  const showLanguageSwitcher = header?.showLanguageSwitcher !== false

  const currentLocale = pathname.split('/')[1] || 'en'
  const getHref = (path: string) => `/${currentLocale}${path}`
  // Menu de Sanity (Paramètres du site > Menus), sinon le menu d'origine.
  const navigation = resolveMenu('header', settings?.menus, currentLocale, { showOffers: settings?.showOffers === true })
  const isActive = (path: string) => (path ? pathname.startsWith(getHref(path)) : pathname === getHref(''))
  // Petite maison « Accueil » avant le menu, sauf si l'Accueil figure déjà dans le menu (Paramètres du site > Menus).
  const showHomeIcon = !navigation.some((item) => item.href === '')
  const onHome = isActive('')

  const changeLocale = (locale: string) => {
    const segments = pathname.split('/')
    if (segments[1] && locales.some((item) => item.code === segments[1])) {
      segments[1] = locale
      return segments.join('/') || `/${locale}`
    }
    return `/${locale}${pathname === '/' ? '' : pathname}`
  }

  // Ferme le menu mobile au changement de page et bloque le défilement quand il est ouvert.
  useEffect(() => setMobileOpen(false), [pathname])
  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMobileOpen(false)
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
    }
  }, [mobileOpen])

  const languageSwitcher = showLanguageSwitcher && (
    <nav aria-label="Langue / Language" className="flex items-center gap-0.5 sm:gap-1">
      {locales.map((locale) => {
        const active = currentLocale === locale.code
        return (
          <Link
            key={locale.code}
            href={changeLocale(locale.code)}
            hrefLang={locale.code}
            lang={locale.code}
            aria-label={locale.name}
            aria-current={active ? 'true' : undefined}
            title={locale.name}
            className={cn(
              'flex h-8 w-9 items-center justify-center rounded-full transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2',
              onDark
                ? active
                  ? 'text-white'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
                : active
                  ? 'text-ink dark:text-white'
                  : 'text-ink/70 hover:bg-ink/5 hover:text-ink dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                locale.flagClass,
                'rounded-[3px] shadow-sm',
                active && (onDark
                  ? 'ring-2 ring-accent-light ring-offset-2 ring-offset-ink'
                  : 'ring-2 ring-accent ring-offset-2 ring-offset-cream-light dark:ring-offset-gray-900'),
              )}
              style={{ width: '18px', height: '12px', backgroundSize: 'cover' }}
            />
          </Link>
        )
      })}
    </nav>
  )

  return (
    <header
      data-scrolled={onDark ? '' : undefined}
      className={cn(
        header?.sticky === false ? 'relative' : 'sticky top-0',
        'z-50 border-b backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300',
        onDark
          ? 'border-white/10 bg-ink/95 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.55)]'
          : 'border-ink/5 bg-cream-light/90 shadow-[0_8px_30px_-18px_rgba(19,48,42,0.35)] dark:border-gray-800 dark:bg-gray-900/90',
      )}
    >
      <div className="container-custom">
        <div className="flex min-h-16 items-center justify-between gap-3 py-2 sm:min-h-20">
          {/* Logo + langues : toujours visibles, sur tous les écrans */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-4 lg:shrink-0">
            {showLogo && (
              <Link
                href={getHref('')}
                className="flex shrink-0 flex-col items-center transition-opacity hover:opacity-80"
                aria-label={SITE_NAME}
              >
                <Image
                  src={logoUrl}
                  alt={SITE_NAME}
                  width={Math.round(logoWidth)}
                  height={logoHeight}
                  sizes={`${Math.round(logoWidth)}px`}
                  className="h-[min(var(--logo-h),44px)] w-auto max-w-[180px] object-contain sm:h-[var(--logo-h)] sm:max-w-[280px]"
                  style={{ ['--logo-h' as string]: `${logoHeight}px`, opacity: logoOpacity }}
                  priority
                />
                <span className={`mt-0.5 hidden whitespace-nowrap text-center text-[10px] font-semibold tracking-wide transition-colors md:block ${onDark ? 'text-white/75' : 'text-ink/70'}`}>
                  {BRAND_SLOGAN}
                </span>
              </Link>
            )}
            {/* Drapeaux des langues et, juste en dessous, les quatre couleurs de saison (de la largeur des drapeaux) */}
            <div className="flex w-max flex-col items-stretch">
              {languageSwitcher}
              <SeasonSwitcher onDark={onDark} />
            </div>
          </div>

          {/* Navigation (grand écran) */}
          {showNavigation && (
            <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 px-2 lg:flex">
              {showHomeIcon && (
                <Link
                  href={getHref('')}
                  aria-current={onHome ? 'page' : undefined}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-1 py-2 text-[0.84rem] font-normal leading-tight tracking-wide transition-colors xl:px-1.5 xl:text-[0.9rem]',
                    onDark
                      ? onHome ? 'text-accent-light' : 'text-white/85 hover:text-accent-light'
                      : onHome ? 'text-accent dark:text-primary-400' : 'text-ink/80 hover:text-accent dark:text-gray-300 dark:hover:text-primary-400',
                  )}
                >
                  <House className="h-4 w-4" aria-hidden="true" />
                  {t('homeLink')}
                </Link>
              )}
              {navigation.map((item) => {
                const href = getHref(item.href)
                const active = isActive(item.href)
                return (
                  <Link
                    key={item.href || 'home'}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-1 py-2 text-[0.84rem] font-normal leading-tight tracking-wide transition-colors xl:px-1.5 xl:text-[0.9rem]',
                      onDark
                        ? active
                          ? 'text-accent-light'
                          : 'text-white/85 hover:text-accent-light'
                        : active
                          ? 'text-accent dark:text-primary-400'
                          : 'text-ink/80 hover:text-accent dark:text-gray-300 dark:hover:text-primary-400',
                    )}
                  >
                    <LinkIcon href={item.href || '/'} className="h-3.5 w-3.5 opacity-70" />
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'absolute inset-x-1.5 -bottom-0.5 h-0.5 origin-left rounded-full transition-transform duration-300',
                        onDark ? 'bg-accent-light' : 'bg-accent',
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                      )}
                    />
                  </Link>
                )
              })}
            </nav>
          )}

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href={getHref('/my-way')}
              aria-label="My Way"
              title="My Way"
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2',
                onDark
                  ? 'border-white/20 bg-white/10 text-white hover:border-accent-light/60 hover:text-accent-light focus-visible:ring-accent-light'
                  : 'border-ink/10 bg-white/70 text-[#13302A] hover:border-accent/50 hover:text-accent focus-visible:ring-accent',
              )}
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" />
              {/* Icône + libellé dès 640 px (21/12/2026 : la place libérée par « Demander un devis » le permet) */}
              <span className="hidden sm:inline">My Way</span>
            </Link>
            {/* Grand écran : WhatsApp me et Écrivez-moi seuls (21/12/2026, « Demander un devis » retiré du bandeau pour laisser
                de la place au menu ; il reste dans le menu mobile, la barre du bas et les pages). */}
            <ContactMeButtons locale={currentLocale} tone={onDark ? 'light' : 'dark'} compact size="sm" channels={['whatsapp', 'mail']} className="!hidden shrink-0 flex-nowrap xl:!flex" />
            {/* Choix du thème : dans le pied de page sur grand écran (place pour le menu), dans le menu mobile sinon. */}
            {(showNavigation || showThemeToggle) && (
              <button
                type="button"
                aria-label={mobileOpen ? t('menuClose') : t('menuOpen')}
                aria-expanded={mobileOpen}
                aria-controls="mobile-menu"
                onClick={() => setMobileOpen((open) => !open)}
                className={cn(
                  'rounded-lg p-2 transition-colors lg:hidden',
                  onDark ? 'text-white hover:bg-white/10' : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
                )}
              >
                {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            )}
          </div>
        </div>

        {/* Menu mobile */}
        {mobileOpen && (showNavigation || showThemeToggle) && (
          <div id="mobile-menu" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-gray-100 py-3 lg:hidden dark:border-gray-800">
            {showNavigation && (
              <nav className="flex flex-col gap-1">
                {showHomeIcon && (
                  <Link
                    href={getHref('')}
                    aria-current={onHome ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-colors',
                      onHome
                        ? 'bg-accent/10 text-accent dark:bg-gray-800 dark:text-primary-400'
                        : 'text-ink hover:bg-ink/5 active:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
                    )}
                  >
                    <House className="h-4 w-4 opacity-70" aria-hidden="true" />
                    {t('homeLink')}
                  </Link>
                )}
                {navigation.map((item) => {
                  const href = getHref(item.href)
                  const active = isActive(item.href)
                  return (
                    <Link
                      key={item.href || 'home'}
                      href={href}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium transition-colors',
                        active
                          ? 'bg-accent/10 text-accent dark:bg-gray-800 dark:text-primary-400'
                          : 'text-ink hover:bg-ink/5 active:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800',
                      )}
                    >
                      <LinkIcon href={item.href || '/'} className="opacity-70" />
                      {item.label}
                    </Link>
                  )
                })}
                <QuoteRow locale={currentLocale} className="mt-3 !w-full">
                  <Link href={getHref(BOOK_PATH)} onClick={() => setMobileOpen(false)} className="btn-accent min-w-0 flex-1">
                    <LinkIcon href="/devis" />
                    {t('quote')}
                  </Link>
                </QuoteRow>
              </nav>
            )}
            {showThemeToggle && (
              <div className="mt-3 flex items-center justify-end border-t border-gray-100 pt-3 dark:border-gray-800">
                <ThemeToggle />
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
