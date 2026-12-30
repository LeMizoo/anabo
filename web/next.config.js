const createNextIntlPlugin = require('next-intl/plugin')

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingIncludes: {
    '/': ['./messages/**/*'],
  },

  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        pathname: '/images/**',
      },
      {
        protocol: 'https',
        hostname: 'dynamic-media-cdn.tripadvisor.com',
        pathname: '/media/**',
        // 👇 On ne met PAS de "search" ici, ce qui autorise ?w=...&h=...&s=1
      },
    ],
    formats: ['image/avif', 'image/webp'],
    // Moins de tailles proposées par image (audit du 24/12/2026) : les photos Sanity sont limitées à 1920 px,
    // les tailles 2048 et 3840 ne servaient à rien et alourdissaient chaque page (listes srcset).
    deviceSizes: [640, 828, 1080, 1280, 1920],
    imageSizes: [64, 128, 256, 384],
  },
  // Ne pas annoncer « Next.js » dans les en-têtes (audit du 24/12/2026)
  poweredByHeader: false,

  experimental: {
    optimizePackageImports: ['lucide-react'],
    cpus: 1,
    workerThreads: false,
    webpackMemoryOptimizations: true,
    webpackBuildWorker: false,
    staticGenerationMaxConcurrency: 1,
  },

  // Métadonnées (<title>, description, hreflang…) toujours rendues dans le <head>, jamais
  // diffusées en streaming en fin de page : supprime les erreurs d'hydratation intermittentes
  // (React #418) observées quand generateMetadata répondait après l'envoi de la page,
  // et garantit des balises SEO présentes dès le premier octet pour tous les visiteurs.
  htmlLimitedBots: /.*/,

  productionBrowserSourceMaps: false,
  eslint: { ignoreDuringBuilds: false },
  typescript: { ignoreBuildErrors: false },

  // La galerie est fusionnée dans la page Madagascar (section « photos »).
  async redirects() {
    return [
      // « /admin » tout court : vers le tableau de bord (qui renvoie à la connexion si besoin)
      { source: '/admin', destination: '/admin/dashboard', permanent: false },
      { source: '/:locale(fr|en|it)/gallery', destination: '/:locale/madagascar#photos', permanent: true },
      { source: '/gallery', destination: '/fr/madagascar#photos', permanent: true },
      // Faute de frappe d'un bouton de l'accueil (Sanity) : « /tourideas » au lieu de « /tour-ideas » (30/12/2026)
      { source: '/:locale(fr|en|it)/tourideas', destination: '/:locale/tour-ideas', permanent: true },
      // Ancienne galerie WordPress (« gallery-2 », signalée par Search Console le 18/12/2026)
      { source: '/:locale(fr|en|it)/gallery-2', destination: '/:locale/madagascar#photos', permanent: true },
      { source: '/gallery-2', destination: '/fr/madagascar#photos', permanent: true },
      // Anciennes archives WordPress (catégories, étiquettes, auteurs) encore connues de Google : vers l'accueil (18/12/2026).
      { source: '/:locale(fr|en|it)/:archive(category|tag|author)/:path*', destination: '/:locale', permanent: true },
      { source: '/:archive(category|tag|author)/:path*', destination: '/', permanent: true },
    ]
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Les navigateurs utilisent toujours HTTPS pour ce site (1 an).
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          // Règles de sécurité avancées (audit du 24/12/2026), choisies pour ne rien casser :
          // pas de caméra, micro, localisation ni paiement ; pas de plugins ; site non intégrable ailleurs.
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
          { key: 'Content-Security-Policy', value: "base-uri 'self'; object-src 'none'; frame-ancestors 'self'; upgrade-insecure-requests" },
        ],
      },
    ]
  },
}

module.exports = withNextIntl(nextConfig)
