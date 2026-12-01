import type { LegalPageContent } from '@/lib/legal-pages'
import { AccentTitle } from '@/components/ui/AccentTitle'

export function LegalPage({ content }: { content: LegalPageContent }) {
  return (
    <article className="container-custom mx-auto max-w-4xl px-4 py-16">
      <header className="mb-10">
        <p className="eyebrow">ANABO Roadtrip Madagascar</p>
        <h1 className="mt-3 text-4xl font-bold text-ink">
          <AccentTitle text={content.title} />
        </h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-ink/70">{content.intro}</p>
      </header>

      <div className="space-y-5">
        {content.sections.map((section) => (
          <section key={section.title} className="rounded-2xl border border-ink/10 bg-white p-6 dark:bg-gray-950">
            <h2 className="text-xl font-semibold text-ink">{section.title}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="mt-3 leading-7 text-ink/70">
                {paragraph}
              </p>
            ))}
            {section.items?.length ? (
              <ul className="mt-3 list-disc space-y-1 pl-5 text-ink/70">
                {section.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            ) : null}
          </section>
        ))}
      </div>

      <p className="mt-8 text-sm text-ink/50">{content.updated}</p>
    </article>
  )
}
