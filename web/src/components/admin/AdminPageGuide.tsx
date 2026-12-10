'use client'

import { usePathname } from 'next/navigation'
import { HelpCircle } from 'lucide-react'
import { guideForPath } from '@/lib/admin-guides'

/** Guide repliable en haut de chaque page de l'Admin (fermé par défaut), d'après l'adresse ouverte. */
export function AdminPageGuide({ role }: { role: string }) {
  const pathname = usePathname()
  const guide = guideForPath(pathname || '', role)
  if (!guide) return null
  return (
    <details
      key={pathname} className="group mx-auto mb-5 max-w-7xl rounded-xl border border-blue-100 bg-blue-50/60 text-sm text-blue-950 print:hidden">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-semibold">
        <HelpCircle className="h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
        <span className="flex-1">Guide de la page : {guide.title}</span>
        <span className="text-xs font-medium text-blue-700 group-open:hidden">Afficher</span>
        <span className="hidden text-xs font-medium text-blue-700 group-open:inline">Masquer</span>
        <span aria-hidden="true" className="text-blue-700 transition group-open:rotate-180">▾</span>
      </summary>
      <div className="border-t border-blue-100 px-4 pb-4 pt-3">
        <p className="text-blue-900">{guide.intro}</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          {guide.sections.map((section) => (
            <div key={section.heading}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-blue-800">{section.heading}</h2>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-blue-950/90">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </details>
  )
}
