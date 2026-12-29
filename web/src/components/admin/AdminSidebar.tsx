'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, FileText, LogOut, Home, Server, Database, ExternalLink, Mail, Menu, X, CalendarDays, Car, Calculator, Contact, ChevronDown, CheckCircle2, Settings, SlidersHorizontal, UserCircle, type LucideIcon } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { clearAdminOfflinePages } from '@/lib/offline-pages'
import { AlertBell } from './AlertBell'
import { AdminThemeToggle } from './AdminThemeToggle'
import { AdminLangToggle } from './AdminLangToggle'
import type { AdminLang } from '@/lib/admin-lang-shared'
import { AdminInstallButton } from './AdminInstallButton'
import { AdminSearchButton } from './AdminSearch'
import { AdminRefreshButton } from './AdminAutoRefresh'
import type { AdminAlerts } from '@/lib/admin-alerts'
import { adminMenu, isAdminPageOpen, sectionCount } from '@/lib/admin-menu'
import { useGuideNews } from '@/lib/use-guide-news'

const ICONS: Record<string, LucideIcon> = { jour: CheckCircle2, demandes: FileText, planning: CalendarDays, clients: Contact, parc: Car, argent: Calculator, reglages: Settings, guide: BookOpen }

const TOOLS = [
  { label: 'Sanity Studio', href: 'https://anabo-roadtrip.sanity.studio', icon: Database },
  { label: 'Webmail (anabo.mg)', href: 'https://web3.simafri.cloud/roundcube/', icon: Mail },
  { label: 'cPanel (Simafri)', href: 'https://manager.simafri.com/clientarea.php', icon: Server },
]

/**
 * Menu de l'Admin : une entrée par sujet (src/lib/admin-menu.ts), les pages d'un même sujet sont des onglets en haut de la page.
 * Langue, thème, installation et liens extérieurs, rarement utilisés, sont repliés en bas.
 */
export function AdminSidebar({ userRole, alerts, lang = 'fr' }: { userRole: string; alerts: AdminAlerts | null; lang?: AdminLang }) {
  const pathname = usePathname() || ''
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr)
  const [isOpen, setIsOpen] = useState(false)
  const [showMore, setShowMore] = useState(false)
  // Un compte Chauffeur ne voit que ses voyages et son compte.
  const isDriver = userRole === 'CHAUFFEUR'
  const news = useGuideNews(userRole)

  type Item = { id: string; label: string; href: string; active: boolean; count: number; hasNews: boolean }
  const items: Item[] = adminMenu(userRole).map((section) => ({
    id: section.id,
    label: section.label[lang === 'en' ? 1 : 0],
    href: section.pages[0].href,
    active: section.pages.some((page) => isAdminPageOpen(page.href, pathname)),
    count: sectionCount(section, alerts),
    hasNews: section.pages.some((page) => news.has(page.href)),
  }))
  if (!isDriver) items.push({ id: 'guide', label: t('Guide de l’Admin', 'Admin guide'), href: '/admin/guide', active: isAdminPageOpen('/admin/guide', pathname), count: 0, hasNews: false })

  function renderItems() {
    return items.map((item) => {
      const Icon = isDriver && item.id === 'reglages' ? UserCircle : ICONS[item.id]
      return (
        <Link
          key={item.id}
          href={item.href}
          onClick={closeMenu}
          aria-current={item.active ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
            item.active ? 'bg-accent text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="flex-1 font-medium leading-tight">{item.label}</span>
          {item.hasNews && (
            <span title={t('Page mise à jour : ouvrez son guide pour voir les nouveautés', 'Page updated: open its guide to see what’s new')} className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.active ? 'bg-white' : 'bg-orange-500'}`}>
              <span className="sr-only">{t('Nouveautés', 'What’s new')}</span>
            </span>
          )}
          {item.count > 0 && (
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${item.active ? 'bg-white text-accent' : 'bg-accent text-white'}`}>{item.count}</span>
          )}
        </Link>
      )
    })
  }

  const closeMenu = () => setIsOpen(false)
  const toolLink = 'group flex items-center gap-3 rounded-lg px-4 py-3 text-white/60 transition-colors hover:bg-white/10 hover:text-white'

  return (
    <>
      {/* Barre du haut (mobile) : menu, nom et alertes ; rien ne passe dessous au défilement */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center gap-3 border-b border-white/10 bg-ink px-3 text-white shadow-md md:hidden print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t('Ouvrir le menu', 'Open the menu')}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10"
        >
          <Menu className="h-6 w-6" />
          {news.size > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-ink" aria-label={t('Nouveautés dans l’Admin', 'What’s new in the Admin')} />}
        </button>
        <span className="flex-1 text-lg font-bold tracking-tight">ANABO</span>
        <AdminRefreshButton variant="icon" />
        {!isDriver && <AdminSearchButton variant="icon" />}
        {alerts && <AlertBell initial={alerts} align="right" />}
      </div>

      {/* Overlay sombre (Mobile uniquement) */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={closeMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`print:hidden w-64 bg-ink text-white min-h-screen flex flex-col fixed inset-y-0 left-0 z-50 overflow-y-auto overscroll-contain transition-transform duration-300 md:overflow-visible md:static md:translate-x-0 shrink-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-white">ANABO</h2>
              {/* Sur mobile, la cloche reste dans la barre du haut : pas de doublon dans le menu. */}
              {alerts && <div className="hidden md:block"><AlertBell initial={alerts} /></div>}
            </div>
            <p className="text-xs text-white/60 mt-1 uppercase tracking-widest">{isDriver ? t('Espace chauffeur', 'Driver area') : t('Administration', 'Administration')}</p>
          </div>
          <button type="button" onClick={closeMenu} aria-label={t('Fermer le menu', 'Close the menu')} className="md:hidden text-white/60 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        <nav aria-label={t('Menu de l’Admin', 'Admin menu')} className="mt-4 flex-1 shrink-0 space-y-1 px-4">
          {renderItems()}
        </nav>

        <div className="mt-auto space-y-1 border-t border-white/10 p-4">
          <button type="button" onClick={() => setShowMore((v) => !v)} aria-expanded={showMore} className={`${toolLink} w-full text-left`}>
            <SlidersHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="flex-1 font-medium leading-tight">{isDriver ? t('Langue et thème', 'Language and theme') : t('Langue, thème, liens', 'Language, theme, links')}</span>
            <ChevronDown className={`h-4 w-4 transition ${showMore ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
          {showMore && (
            <div className="space-y-1 pb-2">
              <div className="-mx-4 space-y-3 px-0 py-2">
                <AdminLangToggle lang={lang} />
                <AdminThemeToggle lang={lang} />
              </div>
              <AdminInstallButton />
              {!isDriver && TOOLS.map(({ label, href, icon: Icon }) => (
                <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={toolLink}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="flex-1 font-medium">{label}</span>
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
          <Link href="/fr" onClick={closeMenu} className={toolLink}>
            <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="font-medium">{t('Retour au site', 'Back to the site')}</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              // Pages de l’Admin gardées pour la lecture hors ligne : effacées de l’appareil avant la déconnexion.
              await clearAdminOfflinePages()
              await signOut({ callbackUrl: '/admin/login' })
            }}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 transition-colors rounded-lg hover:bg-white/10"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">{t('Déconnexion', 'Sign out')}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
