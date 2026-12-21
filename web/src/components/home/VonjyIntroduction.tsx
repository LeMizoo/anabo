import Image from 'next/image'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { getImageUrl } from '@/lib/sanity'
import type { HomeIntro } from '@/lib/types'

type Props = {
  locale: 'fr' | 'en' | 'it'
  intro?: HomeIntro | null
}

export async function VonjyIntroduction({ locale, intro }: Props) {
  const t = await getTranslations('home')
  // Textes, points forts, lien du profil et photo modifiables dans Sanity (Paramètres du site > Accueil – Vonjy) ; un champ vide garde le texte du site.
  const texts = intro?.[locale] || {}
  const photoUrl = (intro?.photo?.asset?.url && getImageUrl(intro.photo.asset.url, 1200, 85)) || '/sary/vonjy-accueil.jpeg'
  const hotspot = intro?.photo?.asset?.url ? intro.photo.hotspot : undefined
  const objectPosition = hotspot ? `${Math.round(hotspot.x * 100)}% ${Math.round(hotspot.y * 100)}%` : '50% 68%'

  return (
    <section id="vonjy" className="container-custom py-14 md:py-20">
      <div className="grid overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-sm md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[4/5] min-h-64 bg-cream sm:aspect-[4/3] md:aspect-auto md:min-h-[28rem]">
          {/* Photo en portrait : cadrage sur Vonjy et son Prado (moitié basse de l’image). */}
          <Image
            src={photoUrl}
            alt={texts.photoAlt || t('vonjyPhotoAlt')}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover"
            style={{ objectPosition }}
          />
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-9 md:p-12">
          <p className="eyebrow">{texts.eyebrow || t('vonjyEyebrow')}</p>
          <h2 className="mt-3 font-caflisch text-3xl font-normal leading-tight text-[#13302A] sm:text-4xl">
            {texts.title || t('vonjyPresentationTitle')}
          </h2>
          <p className="mt-5 max-w-xl leading-7 text-ink/70">
            {texts.text || t('vonjyPresentationText')}
          </p>
          <ul className="mt-5 grid gap-2 sm:grid-cols-2">
            {[texts.highlight1?.trim() || t('localGuideHighlight'), texts.highlight2?.trim() || t('allInOneHighlight')].map((highlight) => (
              <li
                key={highlight}
                className="rounded-xl border border-ink/10 bg-cream/60 px-4 py-3 text-sm font-medium leading-6 text-ink"
              >
                {highlight}
              </li>
            ))}
          </ul>
          <Link href={`/${locale}/chauffeur-guide`} className="mt-4 w-fit text-sm font-semibold text-accent underline underline-offset-4">
            {texts.profileLinkLabel || { fr: 'Voir mon profil de chauffeur-guide', en: 'See my driver-guide profile', it: 'Scoprite il mio profilo di autista-guida' }[locale]} →
          </Link>
          <div className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ContactMeButtons locale={locale} />
            <Link
              href={`/${locale}/about-us`}
              className="btn-ink inline-flex w-full sm:w-fit"
            >
              <LinkIcon href="/about-us" />
              {texts.linkLabel || t('vonjyAboutLink')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
