import Link from 'next/link'
import { Plus } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/lib/i18n'
import { localizeInternalPath } from '@/lib/localized-path'
import { AccentTitle } from '@/components/ui/AccentTitle'
import { LinkIcon } from '@/components/ui/LinkIcon'

type Props = {
  locale: Locale
}

export async function HomeFaqSection({ locale }: Props) {
  const t = await getTranslations('home')
  const questions = [
    { question: t('faqDriverGuideQuestion'), answer: t('faqDriverGuideAnswer') },
    { question: t('faqSafetyQuestion'), answer: t('faqSafetyAnswer') },
    { question: t('faqPlacesQuestion'), answer: t('faqPlacesAnswer') },
  ]

  // Données structurées FAQPage (questions distinctes de la page /faq)
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
  }

  return (
    <section className="container-custom py-12 md:py-16" aria-labelledby="home-faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="home-faq-title"
            className="text-[clamp(1.8rem,3.6vw,2.8rem)] font-light leading-tight text-ink"
          >
            <AccentTitle text={t('faqTitle')} />
          </h2>
          <Link
            href={localizeInternalPath('/faq', locale)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline decoration-accent underline-offset-4"
          >
            <LinkIcon href="/faq" label={t('faqLink')} />
            {t('faqLink')}
          </Link>
        </div>
        <div className="space-y-3">
          {questions.map(({ question, answer }) => (
            <details
              key={question}
              className="group rounded-2xl border border-ink/10 bg-white transition-colors open:border-ink/20 open:shadow-[0_18px_40px_-28px_rgba(19,48,42,0.5)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-medium text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent md:px-6 md:text-lg [&::-webkit-details-marker]:hidden">
                <span>{question}</span>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 transition-all duration-300 group-open:rotate-45 group-open:border-accent group-open:bg-accent group-open:text-white"
                >
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 text-sm leading-7 text-ink/75 md:px-6 md:text-base">
                {answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
