import { PortableText, type PortableTextComponents } from '@portabletext/react'
import type { Locale } from '@/lib/i18n'
import type { LegalPageContent } from '@/lib/legal-pages'
import { AccentTitle } from '@/components/ui/AccentTitle'

/** Texte des sections (Sanity, Portable Text) : paragraphes, petites notes, listes, gras et liens. */
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="mt-3 leading-7">{children}</p>,
    small: ({ children }) => <p className="mt-4 text-sm leading-6 opacity-80">{children}</p>,
  },
  list: {
    bullet: ({ children }) => <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">{children}</ul>,
    number: ({ children }) => <ol className="mt-4 list-decimal space-y-3 pl-6 leading-7">{children}</ol>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
    link: ({ children, value }) => {
      const href = String(value?.href || '')
      const external = /^https?:/.test(href)
      return (
        <a href={href} className="font-semibold text-accent underline underline-offset-2" {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
          {children}
        </a>
      )
    },
  },
}

export function LegalPage({ content, locale }: { content: LegalPageContent; locale: Locale }) {
  return (
    <article className="container-custom mx-auto max-w-4xl px-4 py-16">
      <header className="mb-10">
        <p className="eyebrow">ANABO Roadtrip Madagascar</p>
        <h1 className="mt-3 text-4xl font-bold text-ink">
          <AccentTitle text={content.title} />
        </h1>
        {content.intro ? <p className="mt-5 max-w-3xl text-lg leading-8 text-ink/70">{content.intro}</p> : null}
      </header>

      <div className="space-y-5">
        {content.sections.map((section) =>
          section.tone === 'note' ? (
            <aside key={section._key} id={section.anchor || undefined} className="scroll-mt-28 rounded-2xl bg-amber-50 p-6 text-sm leading-6 text-amber-950">
              <h2 className="font-semibold">{section.title}</h2>
              <PortableText value={section.body as never} components={components} />
            </aside>
          ) : (
            <section key={section._key} id={section.anchor || undefined} className="scroll-mt-28 rounded-2xl border border-ink/10 bg-white p-6 text-ink/70 dark:bg-gray-950">
              <h2 className="text-xl font-semibold text-ink">{section.title}</h2>
              <PortableText value={section.body as never} components={components} />
              {section.companyIdentity && content.identity?.length ? (
                <ul className="mt-3 list-disc space-y-1 pl-5">
                  {content.identity.map((item) => <li key={item}>{item}</li>)}
                </ul>
              ) : null}
            </section>
          ),
        )}
      </div>

      {content.updated ? <p className="mt-8 text-sm text-ink/70">{content.updated}</p> : null}
    </article>
  )
}
