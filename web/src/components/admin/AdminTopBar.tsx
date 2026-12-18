import Link from 'next/link'
import { currentSeason, SEASON_COLORS } from '@/lib/season'
import type { AdminHeaderStats } from '@/lib/admin-header-stats'
import { AdminSearchButton } from './AdminSearch'
import { AdminRefreshButton } from './AdminAutoRefresh'

/**
 * Barre du haut de l'Admin, toujours visible, couleur du menu : saison en cours à Madagascar
 * et chiffres clés du tableau de bord en miniature (chaque chiffre ouvre la liste correspondante).
 * Ordinateur : collée en haut de la zone de contenu. Téléphone : sous la barre du menu, défilement horizontal.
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
        { label: t('Demandes', 'Requests'), value: String(stats.total), href: '/admin/demandes', title: t('Total des demandes', 'Total requests') },
        { label: t('Ce mois-ci', 'This month'), value: String(stats.thisMonth), trend: stats.thisMonth - stats.lastMonthSamePeriod, href: '/admin/demandes', title: t(`Demandes reçues ce mois-ci (${stats.lastMonthSamePeriod} à la même date le mois dernier)`, `Requests this month (${stats.lastMonthSamePeriod} at the same date last month)`) },
        { label: t('À répondre', 'To answer'), value: String(stats.toReply), href: '/admin/demandes?status=NOUVEAU', title: t('Nouvelles demandes à traiter', 'New requests to handle'), alert: stats.toReply > 0 },
        { label: t('À relancer', 'To follow up'), value: String(stats.toFollowUp), href: '/admin/demandes?suivi=relance', title: t('Devis envoyés depuis plus de 7 jours sans réponse', 'Quotes sent over 7 days ago without answer'), alert: stats.toFollowUp > 0 },
        { label: t('Départs 60 j', 'Departures 60 d'), value: String(stats.departures), href: '/admin/planning', title: t('Départs prévus dans les 60 prochains jours', 'Departures in the next 60 days') },
        { label: 'Conversion', value: stats.conversion === null ? '—' : `${stats.conversion} %`, href: '/admin/dashboard', title: t(`Taux de conversion : ${stats.confirmed} confirmé(s) / ${stats.decided} décidé(s)`, `Conversion rate: ${stats.confirmed} confirmed / ${stats.decided} decided`) },
      ]
    : []

  const statLinks = (hidden = false) =>
    items.map((item) => (
      <Link
        key={item.label}
        href={item.href}
        title={item.title}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        className={`inline-flex shrink-0 items-baseline gap-1.5 rounded-md px-2.5 py-1 text-xs transition hover:bg-white/10 ${item.alert ? 'text-orange-300' : 'text-white/70'}`}
      >
        {item.label}
        <strong className={`text-sm font-bold ${item.alert ? 'text-orange-300' : 'text-white'}`}>{item.value}</strong>
        {'trend' in item && typeof item.trend === 'number' && (
          <span className={`text-[11px] font-semibold ${item.trend > 0 ? 'text-green-300' : item.trend < 0 ? 'text-red-300' : 'text-white/50'}`}>
            {item.trend > 0 ? `↑ +${item.trend}` : item.trend < 0 ? `↓ ${item.trend}` : '='}
          </span>
        )}
      </Link>
    ))

  return (
    <>
      {/* Téléphone : sous la barre du menu (h-14), fixe. Les chiffres défilent en continu (bandeau) ;
          le défilement s'arrête quand on pose le doigt, et pas d'animation si l'appareil demande de réduire les mouvements. */}
      <div className="fixed inset-x-0 top-14 z-30 flex h-10 items-center gap-2 border-b border-white/10 bg-ink pl-3 text-white shadow-md short:hidden md:hidden print:hidden">
        {seasonChip}
        {items.length > 0 && (
          <nav aria-label={t('Chiffres clés', 'Key figures')} className="admin-ticker relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-16px),transparent)]">
            <div className="admin-ticker-track flex w-max items-center">
              <div className="flex items-center gap-1 pr-6">{statLinks()}</div>
              <div className="flex items-center gap-1 pr-6">{statLinks(true)}</div>
            </div>
          </nav>
        )}
        <style>{`
          @keyframes admin-ticker { from { transform: translateX(0) } to { transform: translateX(-50%) } }
          .admin-ticker-track { animation: admin-ticker 28s linear infinite }
          .admin-ticker:hover .admin-ticker-track, .admin-ticker:active .admin-ticker-track, .admin-ticker:focus-within .admin-ticker-track { animation-play-state: paused }
          @media (prefers-reduced-motion: reduce) {
            .admin-ticker { overflow-x: auto; scrollbar-width: none }
            .admin-ticker-track { animation: none }
            .admin-ticker-track > div:last-child { display: none }
          }
        `}</style>
      </div>
      {/* Ordinateur : collée en haut de la zone de contenu */}
      <div className="sticky top-0 z-40 -mx-8 -mt-8 mb-6 hidden h-11 items-center justify-between gap-4 overflow-x-auto whitespace-nowrap border-b border-white/10 bg-ink px-8 text-white shadow-md [scrollbar-width:none] md:flex print:hidden [&::-webkit-scrollbar]:hidden">
        <div className="flex shrink-0 items-center gap-2">
          {seasonChip}
          <AdminRefreshButton />
          {stats && <AdminSearchButton />}
        </div>
        {items.length > 0 && (
          <nav aria-label={t('Chiffres clés', 'Key figures')} className="flex items-center gap-1">
            {statLinks()}
          </nav>
        )}
      </div>
    </>
  )
}
