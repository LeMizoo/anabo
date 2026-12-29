/**
 * Guide repliable en haut de la fenêtre « Demande de devis » (comme le guide des pages Admin).
 * C'est Vonjy qui parle ; vouvoiement dans les trois langues (voi en italien).
 * Au-dessus : un mot personnel de Vonjy avec sa photo, pour que la demande parte vers quelqu'un.
 */
import Image from 'next/image'
import { useCopy } from '@/lib/use-copy'

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- les appelants passent encore la langue
export function QuoteFormGuide(_props: { locale?: string }) {
  const g = useCopy('quoteFormGuide')
  const steps = Array.from({ length: 12 }, (_, i) => ({ title: g[`step${i + 1}_title`], text: g[`step${i + 1}_text`] })).filter((s) => s.title || s.text)
  // « Tes envies » vient juste après le type de prestation, comme dans le formulaire
  if (g.wishes_title) steps.splice(1, 0, { title: g.wishes_title, text: g.wishes_text })
  const h = useCopy('quoteFormHello')
  return (
    <>
    <div className="mb-4 flex items-start gap-3 rounded-2xl bg-[#F6F1E9] p-3 text-left">
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
        {/* Recadrage sur le visage de Vonjy (même réglage que la fiche circuit) */}
        <Image src="/sary/vonjy-accueil.jpeg" alt="" fill sizes="160px" className="object-cover" style={{ objectPosition: '23% 60%', transform: 'scale(3.2)', transformOrigin: '5% 63%' }} />
      </span>
      <span className="min-w-0 text-sm leading-5 text-[#13302A]">
        <span className="block font-semibold">{h.name}</span>
        <span className="block text-[#13302A]/80">{h.text}</span>
      </span>
    </div>
    <details className="group mb-6 rounded-2xl border border-[#13302A]/15 bg-white/70 text-left">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-[#13302A] [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#13302A]/40 text-xs">?</span>
        <span className="flex-1">{g.title}</span>
        <span className="text-xs font-medium text-[#13302A]/70 group-open:hidden">{g.show}</span>
        <span className="hidden text-xs font-medium text-[#13302A]/70 group-open:inline">{g.hide}</span>
        <span aria-hidden="true" className="text-[#13302A]/70 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="space-y-3 border-t border-[#13302A]/10 px-4 py-3 text-sm text-gray-700">
        <p>{g.intro}</p>
        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#13302A] text-[11px] font-semibold text-white">{i + 1}</span>
              <span><strong className="text-[#13302A]">{s.title}{g.sep}</strong>{s.text}</span>
            </li>
          ))}
        </ol>
        <p className="rounded-lg bg-[#F6F1E9] px-3 py-2 text-[#13302A]">{g.note}</p>
      </div>
    </details>
    </>
  )
}
