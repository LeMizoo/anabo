'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, LayoutDashboard, FileText, LogOut, Home, Server, Database, ExternalLink, Users, Mail, Menu, X, UserCircle, CalendarDays, Car, Wallet, Calculator, BadgePercent, Contact, ChevronDown, CheckCircle2, Smartphone, type LucideIcon, MessageSquareQuote } from 'lucide-react'
import { signOut } from 'next-auth/react'
import { clearAdminOfflinePages } from '@/lib/offline-pages'
import { AlertBell } from './AlertBell'
import { AdminModeToggle } from './AdminModeToggle'
import { AdminThemeToggle } from './AdminThemeToggle'
import { AdminLangToggle } from './AdminLangToggle'
import type { AdminLang } from '@/lib/admin-lang-shared'
import { AdminInstallButton } from './AdminInstallButton'
import { AdminSearchButton } from './AdminSearch'
import { AdminRefreshButton } from './AdminAutoRefresh'
import type { AdminAlerts } from '@/lib/admin-alerts'
import { freshNews, GUIDE_SEEN_EVENT, guideByKey, guideKeysForMenu, guideSeenStorageKey, newsVersion } from '@/lib/admin-guides'

export function AdminSidebar({ userRole, alerts, mode = 'avance', lang = 'fr' }: { userRole: string; alerts: AdminAlerts | null; mode?: 'simple' | 'avance'; lang?: AdminLang }) {
  const pathname = usePathname()
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr)
  const [isOpen, setIsOpen] = useState(false)

  // Un compte Chauffeur ne voit que ses voyages et son compte.
  const isDriver = userRole === 'CHAUFFEUR'
  const primaryItems = isDriver
    ? [{ label: t('Mes voyages', 'My trips'), href: '/admin/planning', icon: CalendarDays }]
    : [
        { label: t('Tableau de bord', 'Dashboard'), href: '/admin/dashboard', icon: LayoutDashboard },
        { label: t('À valider', 'To validate'), href: '/admin/a-valider', icon: CheckCircle2 },
        { label: t('Demandes de devis', 'Quote requests'), href: '/admin/demandes', icon: FileText },
        { label: t('Clients', 'Clients'), href: '/admin/clients', icon: Contact },
        { label: t('Témoignages', 'Testimonials'), href: '/admin/temoignages', icon: MessageSquareQuote },
        { label: t('Planning', 'Schedule'), href: '/admin/planning', icon: CalendarDays },
        // Le Super admin trouve Gestion du parc dans Administration ; l'Admin y gère les chauffeurs.
        ...(userRole === 'SUPER_ADMIN' ? [] : [{ label: t('Chauffeurs', 'Drivers'), href: '/admin/parc', icon: Car }]),
      ]

  const adminItems = userRole === 'SUPER_ADMIN' ? [
    { label: t('Comptabilité', 'Accounting'), href: '/admin/comptabilite', icon: Calculator },
    { label: t('Gestion du parc', 'Fleet management'), href: '/admin/parc', icon: Car },
    { label: t('Promotions', 'Promotions'), href: '/admin/promotions', icon: BadgePercent },
    { label: t('Paiement et acompte', 'Payment and deposit'), href: '/admin/paiement', icon: Wallet },
    { label: t('Utilisateurs', 'Users'), href: '/admin/utilisateurs', icon: Users },
  ] : []
  // « Applications Android » reste visible en mode Simple comme en mode Avancé (Super admin).
  const accountItems = [
    { label: t('Mon compte', 'My account'), href: '/admin/mon-compte', icon: UserCircle },
    ...(userRole === 'SUPER_ADMIN' ? [{ label: t('Applications Android', 'Android apps'), href: '/admin/applications', icon: Smartphone }] : []),
  ]

  // Mode simple : l'essentiel du quotidien ; Clients et les réglages passent sous « Plus d'options ».
  const simple = !isDriver && mode === 'simple'
  const isClients = (item: { href: string }) => item.href === '/admin/clients'
  const workItems = simple ? primaryItems.filter((item) => !isClients(item)) : primaryItems
  const advancedItems = simple ? [...primaryItems.filter(isClients), ...adminItems] : []
  const onAdvancedPage = advancedItems.some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
  const [showAdvanced, setShowAdvanced] = useState(onAdvancedPage)

  // Dossiers en attente sur la page « À valider » (mêmes compteurs que la cloche)
  const toValidate = alerts ? alerts.newRequests + alerts.quotesToSend + alerts.depositsPending + (alerts.documentsToReview ?? 0) + (alerts.tripsToArchive ?? 0) + (alerts.emailsBounced ?? 0) : 0

  // Pages dont le guide a des nouveautés pas encore lues sur cet appareil (point orange dans le menu)
  const [newsHrefs, setNewsHrefs] = useState<Set<string>>(new Set())
  useEffect(() => {
    const hrefs = [...primaryItems, ...adminItems].map((item) => item.href)
    const refresh = () => {
      const found = new Set<string>()
      for (const href of hrefs) {
        const unseen = guideKeysForMenu(href, userRole).some((key) => {
          const news = freshNews(guideByKey(key))
          if (!news) return false
          try {
            return localStorage.getItem(guideSeenStorageKey(key)) !== newsVersion(news)
          } catch {
            return false
          }
        })
        if (unseen) found.add(href)
      }
      setNewsHrefs(found)
    }
    refresh()
    window.addEventListener(GUIDE_SEEN_EVENT, refresh)
    return () => window.removeEventListener(GUIDE_SEEN_EVENT, refresh)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRole, mode])
  const advancedHasNews = advancedItems.some((item) => newsHrefs.has(item.href))

  function renderItems(items: { label: string; href: string; icon: LucideIcon }[]) {
    return items.map((item) => {
      const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
      const Icon = item.icon
      return (
        <Link
          key={item.href}
          href={item.href}
          onClick={closeMenu}
          className={`flex items-center gap-3 rounded-lg px-4 py-3 transition-colors ${
            isActive ? 'bg-accent text-white' : 'text-white/65 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Icon className="h-5 w-5" />
          <span className="flex-1 font-medium">{item.label}</span>
          {newsHrefs.has(item.href) && (
            <span title={t('Page mise à jour : ouvrez son guide pour voir les nouveautés', 'Page updated: open its guide to see what’s new')} className="relative flex h-2.5 w-2.5">
              <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${isActive ? 'bg-white' : 'bg-orange-400'}`} aria-hidden="true" />
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isActive ? 'bg-white' : 'bg-orange-500'}`} />
              <span className="sr-only">{t('Nouveautés', 'What’s new')}</span>
            </span>
          )}
          {item.href === '/admin/temoignages' && (alerts?.testimonialsToReview ?? 0) > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${isActive ? 'bg-white text-accent' : 'bg-accent text-white'}`}>{alerts?.testimonialsToReview}</span>
          )}
          {item.href === '/admin/a-valider' && toValidate > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${isActive ? 'bg-white text-accent' : 'bg-accent text-white'}`}>{toValidate}</span>
          )}
        </Link>
      )
    })
  }

  const closeMenu = () => setIsOpen(false)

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
          {newsHrefs.size > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-ink" aria-label={t('Nouveautés dans l’Admin', 'What’s new in the Admin')} />}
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

        <nav className="mt-6 flex-1 shrink-0 space-y-5 px-4">
          {!isDriver && (
            <section className="space-y-1">
              {renderItems([{ label: t('Guide de l’Admin', 'Admin guide'), href: '/admin/guide', icon: BookOpen }])}
            </section>
          )}
          <section className="border-b border-white/10 pb-4">
            <AdminLangToggle lang={lang} />
          </section>

          <section className="space-y-1">
            <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-white/50">{t('Espace de travail', 'Workspace')}</p>
            {renderItems(workItems)}
          </section>

          {simple && advancedItems.length > 0 && (
            <section className="space-y-1 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                aria-expanded={showAdvanced}
                className="flex w-full items-center justify-between rounded-lg px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white/50 hover:bg-white/10 hover:text-white"
              >
                <span className="flex items-center gap-2">
                  {t('Plus d’options', 'More options')}
                  {advancedHasNews && !showAdvanced && <span className="h-2 w-2 rounded-full bg-orange-500" title={t('Une page a des nouveautés', 'A page has news')} />}
                </span>
                <ChevronDown className={`h-4 w-4 transition ${showAdvanced ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {showAdvanced && renderItems(advancedItems)}
            </section>
          )}

          {!simple && adminItems.length > 0 && <section className="space-y-1 border-t border-white/10 pt-4">
            <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-white/50">{t('Administration', 'Administration')}</p>
            {renderItems(adminItems)}
          </section>}

          <section className="space-y-1 border-t border-white/10 pt-4">
            <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-white/50">{t('Compte', 'Account')}</p>
            {renderItems(accountItems)}
          </section>

          {!isDriver && <>
          <div className="border-t border-white/10 pt-4 pb-2">
            <p className="px-4 text-xs font-semibold text-white/50 uppercase tracking-wider mb-2">{t('Outils externes', 'External tools')}</p>
          </div>

          <a href="https://manager.simafri.com/clientarea.php" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 text-white/60 hover:bg-white/10 hover:text-white transition-colors rounded-lg group">
            <Server className="w-5 h-5 text-white/50 group-hover:text-white" />
            <span className="font-medium flex-1">cPanel (Simafri)</span>
            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>

          <a href="https://amaretto.hostns.io:2096/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 text-white/60 hover:bg-white/10 hover:text-white transition-colors rounded-lg group">
            <Mail className="w-5 h-5 text-white/50 group-hover:text-white" />
            <span className="font-medium flex-1">Webmail (anabo.mg)</span>
            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>

          <a href="https://anabo-roadtrip.sanity.studio" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-4 py-3 text-white/60 hover:bg-white/10 hover:text-white transition-colors rounded-lg group">
            <Database className="w-5 h-5 text-white/50 group-hover:text-white" />
            <span className="font-medium flex-1">Sanity Studio</span>
            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
          </>}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 mt-auto">
          {/* Affichage et thème : réglages rares, en bas du menu */}
          <div className="-mx-4 space-y-3 pb-2">
            {!isDriver && <AdminModeToggle mode={mode} lang={lang} />}
            <AdminThemeToggle lang={lang} />
          </div>
          <AdminInstallButton />
          <Link href="/fr" onClick={closeMenu} className="flex items-center gap-3 px-4 py-3 text-white/60 hover:text-white transition-colors rounded-lg hover:bg-white/10">
            <Home className="w-5 h-5" />
            <span className="font-medium">{t('Retour au site', 'Back to the site')}</span>
          </Link>
          
          <button 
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
