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
      {/* Points qui glissent le long des ondes (grand écran, mouvement réduit respecté) */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 -z-10 hidden h-full w-[52%] motion-reduce:!hidden lg:block" viewBox="0 0 700 800" preserveAspectRatio="xMidYMid slice" fill="none">
        <path id="hero-wave-a" d="M-40 250c140-70 260 50 400 0s240-80 380-10" stroke="#D2540F" strokeOpacity=".22" strokeWidth="1.2" />
        <path id="hero-wave-b" d="M-40 610c150-60 250 55 410 5s230-70 370 5" stroke="#D2540F" strokeOpacity=".18" strokeWidth="1.2" />
        <circle r="5" fill="#D2540F">
          <animateMotion dur="16s" repeatCount="indefinite" rotate="auto">
            <mpath href="#hero-wave-a" />
          </animateMotion>
        </circle>
        <circle r="10" fill="#D2540F" opacity=".15">
          <animateMotion dur="16s" repeatCount="indefinite">
            <mpath href="#hero-wave-a" />
          </animateMotion>
        </circle>
        <circle r="4" fill="#13302A" opacity=".55">
          <animateMotion dur="22s" begin="-7s" repeatCount="indefinite" keyPoints="1;0" keyTimes="0;1" calcMode="linear">
            <mpath href="#hero-wave-b" />
          </animateMotion>
        </circle>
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
