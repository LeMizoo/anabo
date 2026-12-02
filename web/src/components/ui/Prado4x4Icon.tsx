import type { ReactNode, SVGProps } from 'react'

type Props = SVGProps<SVGGElement> & {
  children?: ReactNode
}

// Couleurs de la charte : carrosserie = couleur courante (terre rouge ou encre selon l'emplacement),
// détails clairs = crème, roues = encre.
const CREAM = '#FAF7F2'
const INK = '#13302A'
const SPOKE_ANGLES = [30, 60, 120, 150, 210, 240, 300, 330]

/** Roue avec crampons et jante crème (dessin d'origine en 120 × 75). */
function Wheel({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 52.5)`} fill={INK}>
      <circle r="10.5" />
      <rect x="-1.8" y="-12.5" width="3.6" height="2.5" rx="0.6" />
      <rect x="-1.8" y="10" width="3.6" height="2.5" rx="0.6" />
      <rect x="-12.5" y="-1.8" width="2.5" height="3.6" rx="0.6" />
      <rect x="10" y="-1.8" width="2.5" height="3.6" rx="0.6" />
      {SPOKE_ANGLES.map((angle) => (
        <rect key={angle} x="-1.8" y="-12.5" width="3.6" height="2.5" rx="0.6" transform={`rotate(${angle})`} />
      ))}
      <circle r="5.5" fill={CREAM} />
      <circle r="2.2" />
    </g>
  )
}

/**
 * Toyota Prado 4x4 de profil. S'insère dans un repère 64 × 40 (sol vers y ≈ 33) :
 * le dessin d'origine en 120 × 75 est mis à l'échelle (64 / 120).
 */
export function Prado4x4Icon({ children, ...props }: Props) {
  return (
    <g {...props}>
      <g transform="scale(0.5333)">
        <g fill="currentColor">
          {/* Galerie de toit */}
          <path d="M18 16.5C18 15.2 19 14.5 20.5 14.5L62 14.5C63.5 14.5 64.5 15.2 64.5 16.5L64.5 17.5L18 17.5Z" />
          <rect x="23" y="17" width="3" height="3.5" />
          <rect x="41" y="17" width="3" height="3.5" />
          <rect x="58" y="17" width="3" height="3.5" />
          {/* Roue de secours */}
          <rect x="7" y="32" width="5.5" height="17" rx="2" />
          {/* Carrosserie, vitres évidées */}
          <path
            fillRule="evenodd"
            d="M14 21.5C14 20.2 15 19.5 16.5 19.5L64 19.5C66 19.5 67.5 20.5 69 22L79 31.5L104 33.5C107 33.8 109 35.5 109.5 38.5L110.5 46.5L112 46.5C113 46.5 113.5 47.2 113.5 48.2L113.5 51C113.5 52 112.8 52.5 111.5 52.5L103.5 52.5C103.5 44.5 97 38.5 89 38.5C81 38.5 74.5 44.5 74.5 52.5L46.5 52.5C46.5 44.5 40 38.5 32 38.5C24 38.5 17.5 44.5 17.5 52.5L13 52.5C12 52.5 11.5 51.8 11.5 50.8L11.5 48.5L14 48.5Z M18.5 23L18.5 32L36.5 32L36.5 23Z M40 23L40 32L56.5 32L56.5 23Z M60 23L60 32L74.5 32L65.5 23Z"
          />
        </g>
        {/* Baguette de capot et phare */}
        <rect x="82" y="35.5" width="18" height="1.5" rx="0.75" fill={CREAM} />
        <rect x="106.5" y="38.5" width="3" height="4.5" rx="1" fill={CREAM} />
        <Wheel x={32} />
        <Wheel x={89} />
      </g>
      {children}
    </g>
  )
}
