'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { AdminAlerts } from '@/lib/admin-alerts'
import { adminSectionForPath, isAdminPageOpen, pageCount } from '@/lib/admin-menu'
import { useGuideNews } from '@/lib/use-guide-news'
import { StickyTabs } from './StickyTabs'

/** Onglets des pages réunies sous une même entrée du menu (ex. Clients · Témoignages), figés en haut. Rien si l'entrée n'a qu'une page. */
export function AdminSectionTabs({ role, alerts, lang = 'fr' }: { role: string; alerts: AdminAlerts | null; lang?: 'fr' | 'en' }) {
  const pathname = usePathname() || ''
  const section = adminSectionForPath(role, pathname)
  const news = useGuideNews(role)
  if (!section || section.pages.length < 2) return null
  const l = lang === 'en' ? 1 : 0

  return (
    <StickyTabs label={section.label[l]} activeKey={pathname} className="-mt-2 mb-5 md:-mt-6">
      {section.pages.map((page) => {
        const active = isAdminPageOpen(page.href, pathname)
        const count = pageCount(page, alerts)
        return (
          <Link
            key={page.href}
            href={page.href}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${active ? 'border-ink bg-ink text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            {page.label[l]}
            {count > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold leading-none text-white">{count}</span>}
            {!active && news.has(page.href) && <span className="h-2 w-2 rounded-full bg-orange-500" title={lang === 'en' ? 'What’s new' : 'Nouveautés'} />}
          </Link>
        )
      })}
    </StickyTabs>
  )
}
