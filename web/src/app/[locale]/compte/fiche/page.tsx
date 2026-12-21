import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { FileDown } from 'lucide-react'
import { locales, type Locale } from '@/lib/i18n'
import { LinkIcon } from '@/components/ui/LinkIcon'
import { getCopy } from '@/lib/copy-server'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ circuit?: string; erreur?: string }>
}

export const dynamic = 'force-dynamic'

const SLUG = /^[a-z0-9-]{1,120}$/


export async function generateMetadata(): Promise<Metadata> {
  return { robots: { index: false, follow: false } }
}

/** Accès à la fiche PDF d'un circuit : référence d'une demande ANABO, ou connexion Google (My Way). */
export default async function CircuitSheetAccessPage({ params, searchParams }: Props) {
  const [{ locale: localeParam }, query] = await Promise.all([params, searchParams])
  if (!locales.includes(localeParam as Locale)) notFound()
  const locale = localeParam as Locale
  const slug = query.circuit || ''
  if (!SLUG.test(slug)) notFound()
  const text = await getCopy('sheetAccessPage', locale)
  const back = `/${locale}/${slug}#fiche`

  return (
    <main className="container-custom flex flex-1 items-center justify-center py-16">
      <section className="w-full max-w-lg rounded-3xl border border-ink/10 bg-white p-7 shadow-sm sm:p-10">
        <p className="eyebrow">My Way</p>
        <h1 className="mt-3 font-caflisch text-3xl font-normal text-[#13302A] sm:text-4xl">{text.title}</h1>
        <p className="mt-3 leading-7 text-ink/70">{text.intro}</p>

        <form action="/api/fiche-circuit" method="get" className="mt-7" data-testid="fiche-ref-form">
          <input type="hidden" name="circuit" value={slug} />
          <input type="hidden" name="lang" value={locale} />
          <input type="hidden" name="telecharger" value="1" />
          <label htmlFor="fiche-ref" className="block text-sm font-semibold text-[#13302A]">{text.refLabel}</label>
          <input
            id="fiche-ref"
            name="ref"
            required
            maxLength={32}
            autoComplete="off"
            spellCheck={false}
            placeholder="AR-…"
            aria-describedby="fiche-ref-help"
            className="mt-2 w-full rounded-xl border border-ink/20 px-4 py-3 font-mono uppercase tracking-wide text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
          />
          <p id="fiche-ref-help" className="mt-2 text-xs leading-5 text-ink/70">{text.refHelp}</p>
          {query.erreur === '1' && (
            <p role="alert" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-900">{text.error}</p>
          )}
          <button
            type="submit"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#13302A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <FileDown aria-hidden="true" className="h-4 w-4" />
            {text.refButton}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-ink/50">
          <span className="h-px flex-1 bg-ink/10" />{text.or}<span className="h-px flex-1 bg-ink/10" />
        </div>

        <Link
          href={`/${locale}/compte/connexion?returnTo=${encodeURIComponent(back)}`}
          className="inline-flex w-full items-center justify-center rounded-full border border-[#13302A]/20 px-5 py-3 text-sm font-semibold text-[#13302A] transition hover:border-accent hover:text-accent"
        >
          {text.google}
        </Link>

        <Link href={back} className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#13302A] underline underline-offset-4"><LinkIcon href="/" />{text.back}</Link>
      </section>
    </main>
  )
}
