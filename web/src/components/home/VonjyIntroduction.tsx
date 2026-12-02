import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { ContactMeButtons } from '@/components/ui/ContactMeButtons'

type Props = {
  locale: 'fr' | 'en' | 'it'
}

export async function VonjyIntroduction({ locale }: Props) {
  const t = await getTranslations('home')

  return (
    <section id="vonjy" className="container-custom py-14 md:py-20">
      <div className="grid overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-sm md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[4/5] min-h-64 bg-cream sm:aspect-[4/3] md:aspect-auto md:min-h-[28rem]">
          {/* Photo en portrait : cadrage sur Vonjy et son Prado (moitié basse de l’image). */}
          <Image
            src="/sary/vonjy-accueil.jpeg"
            alt={t('vonjyPhotoAlt')}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover"
            style={{ objectPosition: '50% 68%' }}
          />
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-9 md:p-12">
          <p className="eyebrow">{t('vonjyEyebrow')}</p>
          <h2 className="mt-3 font-caflisch text-3xl font-normal leading-tight text-[#13302A] sm:text-4xl">
            {t('vonjyPresentationTitle')}
          </h2>
          <p className="mt-5 max-w-xl leading-7 text-ink/70">
            {t('vonjyPresentationText')}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href={`/${locale}/about-us`}
              className="btn-ink inline-flex w-fit"
            >
              {t('vonjyAboutLink')}
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <ContactMeButtons locale={locale} />
          </div>
        </div>
      </div>
    </section>
  )
}
