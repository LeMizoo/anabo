import type { AdminRoleName } from '@/lib/admin-access'
import type { AdminAlerts } from '@/lib/admin-alerts'

/**
 * Menu de l'Admin : peu d'entrées, les pages proches réunies sous une même entrée et reliées par des onglets
 * (composant AdminSectionTabs, en haut de la page). Aucune adresse ne change : la cloche, les e-mails, les notifications
 * et le guide ouvrent toujours les mêmes pages.
 */
type Pair = [fr: string, en: string]
type Role = AdminRoleName
export type AdminMenuPage = {
  href: string
  label: Pair
  roles: Role[]
  /** Ce qui attend un clic sur cette page (mêmes chiffres que la cloche) */
  count?: (alerts: AdminAlerts) => number
}
export type AdminMenuSection = { id: string; label: Pair; pages: AdminMenuPage[] }

const TEAM: Role[] = ['SUPER_ADMIN', 'ADMIN']
const SUPER: Role[] = ['SUPER_ADMIN']
const ALL: Role[] = ['SUPER_ADMIN', 'ADMIN', 'CHAUFFEUR']

const SECTIONS: AdminMenuSection[] = [
  { id: 'jour', label: ['Aujourd’hui', 'Today'], pages: [
    { href: '/admin/dashboard', label: ['Tableau de bord', 'Dashboard'], roles: TEAM },
    { href: '/admin/a-valider', label: ['À valider', 'To validate'], roles: TEAM, count: (a) => a.newRequests + a.quotesToSend + a.depositsPending + (a.documentsToReview ?? 0) + (a.tripsToArchive ?? 0) + (a.emailsBounced ?? 0) },
  ] },
  { id: 'demandes', label: ['Demandes de devis', 'Quote requests'], pages: [
    { href: '/admin/demandes', label: ['Demandes de devis', 'Quote requests'], roles: TEAM },
  ] },
  { id: 'planning', label: ['Planning', 'Schedule'], pages: [
    { href: '/admin/planning', label: ['Planning', 'Schedule'], roles: ALL },
  ] },
  { id: 'clients', label: ['Clients et témoignages', 'Clients and testimonials'], pages: [
    { href: '/admin/clients', label: ['Clients', 'Clients'], roles: TEAM },
    { href: '/admin/temoignages', label: ['Témoignages', 'Testimonials'], roles: TEAM, count: (a) => a.testimonialsToReview ?? 0 },
  ] },
  { id: 'parc', label: ['Parc et chauffeurs', 'Fleet and drivers'], pages: [
    { href: '/admin/parc', label: ['Parc et chauffeurs', 'Fleet and drivers'], roles: TEAM },
  ] },
  { id: 'argent', label: ['Comptabilité et tarifs', 'Accounting and rates'], pages: [
    { href: '/admin/comptabilite', label: ['Comptabilité', 'Accounting'], roles: SUPER },
    { href: '/admin/paiement', label: ['Paiement et acompte', 'Payment and deposit'], roles: SUPER },
    { href: '/admin/promotions', label: ['Promotions', 'Promotions'], roles: SUPER },
  ] },
  { id: 'reglages', label: ['Réglages', 'Settings'], pages: [
    { href: '/admin/mon-compte', label: ['Mon compte', 'My account'], roles: ALL },
    { href: '/admin/utilisateurs', label: ['Utilisateurs', 'Users'], roles: SUPER },
    { href: '/admin/traductions', label: ['Pages à aligner', 'Pages to align'], roles: TEAM, count: (a) => a.translationsToDo ?? 0 },
    { href: '/admin/applications', label: ['Applications Android', 'Android apps'], roles: SUPER },
  ] },
]

/** Entrées visibles pour ce rôle. Une entrée réduite à une seule page porte le nom de cette page. */
export function adminMenu(role: string): AdminMenuSection[] {
  return SECTIONS.flatMap((section) => {
    const pages = section.pages.filter((page) => page.roles.includes(role as Role))
    if (pages.length === 0) return []
    if (role === 'CHAUFFEUR' && section.id === 'planning') return [{ ...section, label: ['Mes voyages', 'My trips'] as Pair, pages }]
    if (role === 'ADMIN' && section.id === 'parc') return [{ ...section, label: ['Chauffeurs', 'Drivers'] as Pair, pages }]
    return [{ ...section, label: pages.length === 1 ? pages[0].label : section.label, pages }]
  })
}

export const isAdminPageOpen = (href: string, pathname: string) => pathname === href || pathname.startsWith(`${href}/`)

export const adminSectionForPath = (role: string, pathname: string) =>
  adminMenu(role).find((section) => section.pages.some((page) => isAdminPageOpen(page.href, pathname))) ?? null

export const pageCount = (page: AdminMenuPage, alerts: AdminAlerts | null) => (alerts && page.count ? page.count(alerts) : 0)
export const sectionCount = (section: AdminMenuSection, alerts: AdminAlerts | null) => section.pages.reduce((sum, page) => sum + pageCount(page, alerts), 0)
