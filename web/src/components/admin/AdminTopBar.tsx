import Link from 'next/link'
import { currentSeason, SEASON_COLORS } from '@/lib/season'
import type { AdminHeaderStats } from '@/lib/admin-header-stats'
import { AdminSearchButton } from './AdminSearch'
import { AdminRefreshButton } from './AdminAutoRefresh'

/**
 * Barre du haut de l'Admin, toujours visible, couleur du menu : saison en cours à Madagascar
 * et les trois chiffres à suivre (à répondre, à relancer, départs) ; les autres sont dans le tableau de bord.
 * Ordinateur : collée en haut de la zone de contenu. Téléphone : sous la barre du menu.
 */
export function AdminTopBar({ stats, lang = 'fr' }: { stats: AdminHeaderStats | null; lang?: 'fr' | 'en' }) {
  const t = (fr: string, en: string) => (lang === 'en' ? en : fr)
  const season = currentSeason()
  const dry = season.id === 'seche'
  const seasonChip = (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold" title={dry ? t('Saison sèche à Madagascar : avril à octobre (haute saison)', 'Dry season in Madagascar: April to October (high season)') : t('Saison des pluies à Madagascar : novembre à mars', 'Rainy season in Madagascar: November to March')}>
      <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/30" style={{ backgroundColor: dry ? SEASON_COLORS.DRY : SEASON_COLORS.RAINY }} aria-hidden="true" />
      {dry ? t('Saison sèche', 'Dry season') : t('Saison des pluies', 'Rainy season')}
      <span className="hidden font-normal text-white/60 md:inline">{dry ? t('avr. → oct.', 'Apr → Oct') : t('nov. → mars', 'Nov → Mar')}</span>
    </span>
  )

  const items = stats
    ? [
        { label: t('À répondre', 'To answer'), value: String(stats.toReply), href: '/admin/demandes?status=NOUVEAU', title: t('Nouvelles demandes à traiter', 'New requests to handle'), alert: stats.toReply > 0 },
        { label: t('À relancer', 'To follow up'), value: String(stats.toFollowUp), href: '/admin/demandes?suivi=relance', title: t('Devis envoyés depuis plus de 7 jours sans réponse', 'Quotes sent over 7 days ago without answer'), alert: stats.toFollowUp > 0 },
        { label: t('Départs 60 j', 'Departures 60 d'), value: String(stats.departures), href: '/admin/planning', title: t('Départs prévus dans les 60 prochains jours', 'Departures in the next 60 days') },
      ]
    : []

  const statLinks = () =>
    items.map((item) => (
      <Link
        key={item.label}
        href={item.href}
        title={item.title}
        className={`inline-flex shrink-0 items-baseline gap-1.5 rounded-md px-2.5 py-1 text-xs transition hover:bg-white/10 ${item.alert ? 'text-orange-300' : 'text-white/70'}`}
      >
        {item.label}
        <strong className={`text-sm font-bold ${item.alert ? 'text-orange-300' : 'text-white'}`}>{item.value}</strong>
      </Link>
    ))

  return (
    <>
      {/* Téléphone : sous la barre du menu (h-14), fixe */}
      <div className="fixed inset-x-0 top-14 z-30 flex h-10 items-center gap-2 border-b border-white/10 bg-ink pl-3 text-white shadow-md short:hidden md:hidden print:hidden">
        {seasonChip}
        {items.length > 0 && (
          <nav aria-label={t('À suivre', 'To follow')} className="flex min-w-0 flex-1 items-center overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {statLinks()}
          </nav>
        )}
      </div>
      {/* Ordinateur : collée en haut de la zone de contenu */}
      <div className="sticky top-0 z-40 -mx-8 -mt-8 mb-6 hidden h-11 items-center justify-between gap-4 overflow-x-auto whitespace-nowrap border-b border-white/10 bg-ink px-8 text-white shadow-md [scrollbar-width:none] md:flex print:hidden [&::-webkit-scrollbar]:hidden">
        <div className="flex shrink-0 items-center gap-2">
          {seasonChip}
          <AdminRefreshButton />
          {stats && <AdminSearchButton />}
        </div>
        {items.length > 0 && (
          <nav aria-label={t('À suivre', 'To follow')} className="flex items-center gap-1">
            {statLinks()}
          </nav>
        )}
      </div>
    </>
  )
}
