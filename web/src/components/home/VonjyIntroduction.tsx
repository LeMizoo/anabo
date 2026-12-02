import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

type Props = {
  locale: 'fr' | 'en' | 'it'
}

export async function VonjyIntroduction({ locale }: Props) {
  const t = await getTranslations('home')

  return (
    <section id="vonjy" className="container-custom py-14 md:py-20">
      <div className="grid overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-sm md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative aspect-[4/3] min-h-64 bg-cream md:aspect-auto md:min-h-[25rem]">
          <Image
            src="/sary/MANAGER-580x450.jpg"
            alt={t('vonjyPhotoAlt')}
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover"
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
          <Link
            href={`/${locale}/about-us`}
            className="btn-ink mt-7 inline-flex w-fit"
          >
            {t('vonjyAboutLink')}
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
