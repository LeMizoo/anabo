import type { Config } from 'tailwindcss'

const config: Config = {
  // 👇 Activation du mode sombre 👇
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    'font-sans',
    'font-dm-sans',
    'font-poppins',
    'font-serif',
    'font-playfair-sc',
    'font-perfect-sans',
    'font-script',
    'font-caflisch',
    'font-euphoria',
    'font-haigrast',
    'font-script-alt',
    'font-script-in',
  ],
  theme: {
    // Téléphone tenu en paysage (écran peu haut) : on garde la mise en page téléphone même au-delà de 768 px de large.
    // « short » : écran de moins de 500 px de haut (barres du haut allégées).
    screens: {
      sm: '640px',
      md: { raw: '(min-width: 768px) and (min-height: 500px)' },
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
      short: { raw: '(max-height: 499px)' },
    },
    extend: {
      colors: {
        // Charte : encre vert profond, accent terre rouge, fond crème.
        ink: { DEFAULT: '#13302A', soft: '#1E4A3F', deep: '#0B1F1A' },
        // L'accent suit la couleur de saison choisie dans le Header (variables CSS, voir globals.css).
        accent: {
          DEFAULT: 'rgb(var(--accent-rgb) / <alpha-value>)',
          hover: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
          light: 'rgb(var(--accent-light-rgb) / <alpha-value>)',
        },
        cream: { DEFAULT: '#F6F1E9', light: '#FAF7F2' },
        primary: {
          50: '#fef7ee',
          100: '#fdecd7',
          200: '#fad5ae',
          300: '#f6b77b',
          400: 'rgb(var(--accent-light-rgb) / <alpha-value>)',
          500: '#ed7222',
          600: 'rgb(var(--accent-rgb) / <alpha-value>)',
          700: 'rgb(var(--accent-hover-rgb) / <alpha-value>)',
          800: '#933519',
          900: '#762e18',
          950: '#40150a',
        },
        secondary: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
      },
      // Une seule famille pour tout le site (Outfit) : les polices choisies dans Sanity
      // (scripts, Playfair…) sont ramenées à la charte. L'accent italique des titres utilise Fraunces.
      fontFamily: {
        sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        'dm-sans': ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        display: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        poppins: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        'playfair-sc': ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        script: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        caflisch: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        'perfect-sans': ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        euphoria: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        haigrast: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        'script-alt': ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        'script-in': ['var(--font-outfit)', 'system-ui', 'sans-serif'],
        accent: ['var(--font-fraunces)', 'Georgia', 'serif'],
      },
      container: {
        center: true,
        padding: { DEFAULT: '1rem', sm: '1.5rem', lg: '2rem' },
        screens: { '2xl': '1280px' },
      },
    },
  },
  plugins: [],
}

export default config