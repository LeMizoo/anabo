import type { ReactNode } from 'react'
import { AccentTitle } from '@/components/ui/AccentTitle'

type Props = {
  /** Image (ou repli) déjà positionnée en absolu dans son cadre */
  media: ReactNode
  eyebrow?: string | null
  title: string
  subtitle?: string | null
  /** Classes de hauteur minimale (identiques pour la section et le contenu) */
  heightClass: string
  contentAnimationClass?: string
  titleSizeClass: string
  /** Assombrissement de la photo en mobile (texte posé dessus), 0–100 */
  overlayOpacity?: number
  children?: ReactNode
  id?: string
}

/**
 * Hero de la charte : sur grand écran, texte sur fond crème à gauche et photo pleine hauteur
 * à droite ; sur mobile et tablette, photo plein cadre avec le texte posé dessus.
 */
export function SplitHero({ media, eyebrow, title, subtitle, heightClass, contentAnimationClass = '', titleSizeClass, overlayOpacity = 45, children, id }: Props) {
  return (
    <section id={id} className={`hero-split relative isolate overflow-hidden bg-ink lg:bg-cream ${heightClass}`}>
      <div className="absolute inset-0 -z-20 lg:left-[52%]">
        {media}
        <div aria-hidden="true" className="absolute inset-0 bg-black lg:hidden" style={{ opacity: Math.min(80, Math.max(25, overlayOpacity)) / 100 }} />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/10 lg:hidden" />
        <div aria-hidden="true" className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-cream/60 to-transparent lg:block" />
      </div>
      <div aria-hidden="true" className="contour-lines absolute inset-y-0 left-0 -z-10 hidden w-[52%] lg:block" />
      {/* 4x4 qui roulent le long des ondes (grand écran, mouvement réduit respecté) */}
      <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-1 -z-10 hidden h-16 w-[52%] motion-reduce:!hidden lg:block" viewBox="0 0 700 70" preserveAspectRatio="xMidYMid meet" fill="none">
        <defs>
          {/* 4x4 de profil, roues posées sur l'onde (origine = milieu entre les roues, au sol) */}
          <g id="hero-suv">
            <g transform="translate(-24 -21) scale(1.4)">
              <rect x="9" y="0" width="14" height="1.2" rx=".6" fill="currentColor" opacity=".9" />
              <path d="M2 9 4 4.2Q5 2 7.2 2H24q1.9 0 3.2 1.8L30 7h2.2Q34 7 34 9v3H0v-1.4Q0 9 2 9Z" fill="currentColor" />
              <path d="M8 3.6h7v3.6H6.6ZM16.6 3.6h7q1.3 0 2.1 1.1L27.2 7.2H16.6Z" fill="#FAF7F2" opacity=".92" />
              <rect x="33" y="8.6" width="1.4" height="1.6" rx=".4" fill="#F79A5C" />
              <circle cx="8" cy="12" r="3" fill="#13302A" />
              <circle cx="8" cy="12" r="1.2" fill="#FAF7F2" />
              <circle cx="27" cy="12" r="3" fill="#13302A" />
              <circle cx="27" cy="12" r="1.2" fill="#FAF7F2" />
            </g>
          </g>
        </defs>
        <path id="hero-wave-a" d="M-40 50c140-26 260 18 400 0s240-26 380-4" stroke="#D2540F" strokeOpacity=".25" strokeWidth="1.2" />
        <use href="#hero-suv" className="text-accent">
          <animateMotion dur="18s" repeatCount="indefinite" rotate="auto">
            <mpath href="#hero-wave-a" />
          </animateMotion>
        </use>
      </svg>
      <svg aria-hidden="true" className="pointer-events-none absolute bottom-1 left-0 -z-10 hidden h-16 w-[52%] motion-reduce:!hidden lg:block" viewBox="0 0 700 70" preserveAspectRatio="xMidYMid meet" fill="none">
        <path id="hero-wave-b" d="M-40 52c150-24 250 20 410 2s230-24 370 2" stroke="#D2540F" strokeOpacity=".2" strokeWidth="1.2" />
        <use href="#hero-suv" className="text-ink" opacity=".7">
          <animateMotion dur="24s" begin="-9s" repeatCount="indefinite" rotate="auto">
            <mpath href="#hero-wave-b" />
          </animateMotion>
        </use>
      </svg>

      <div className={`container-custom flex ${heightClass} items-center py-16 sm:py-20`}>
        <div className={`w-full max-w-2xl text-white lg:w-[48%] lg:max-w-none lg:pr-10 lg:text-ink ${contentAnimationClass}`}>
          {eyebrow && <p className="eyebrow mb-5 !text-accent-light lg:!text-accent">{eyebrow}</p>}
          <h1 style={{ fontWeight: 500, letterSpacing: "-0.035em" }} className={`${titleSizeClass} leading-[1.02] [text-shadow:0_2px_24px_rgba(0,0,0,0.35)] lg:[text-shadow:none]`}>
            <AccentTitle text={title} />
          </h1>
          {subtitle && (
            <p className="mt-6 max-w-xl text-[clamp(1.05rem,1.6vw,1.3rem)] leading-relaxed text-white/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.45)] lg:text-ink/75 lg:[text-shadow:none]">
              {subtitle}
            </p>
          )}
          {children}
        </div>
      </div>
    </section>
  )
}
