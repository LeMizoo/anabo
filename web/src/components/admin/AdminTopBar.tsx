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
export function AdminTopBar({ stats }: { stats: AdminHeaderStats | null }) {
  const season = currentSeason()
  const dry = season.id === 'seche'
  const seasonChip = (
    <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold" title={dry ? 'Saison sèche à Madagascar : avril à octobre (haute saison)' : 'Saison des pluies à Madagascar : novembre à mars'}>
      <span className="h-2.5 w-2.5 rounded-full ring-2 ring-white/30" style={{ backgroundColor: dry ? SEASON_COLORS.DRY : SEASON_COLORS.RAINY }} aria-hidden="true" />
      {dry ? 'Saison sèche' : 'Saison des pluies'}
      <span className="hidden font-normal text-white/60 md:inline">{dry ? 'avr. → oct.' : 'nov. → mars'}</span>
    </span>
  )

  const items = stats
    ? [
        { label: 'Demandes', value: String(stats.total), href: '/admin/demandes', title: 'Total des demandes' },
        { label: 'Ce mois-ci', value: String(stats.thisMonth), trend: stats.thisMonth - stats.lastMonthSamePeriod, href: '/admin/demandes', title: `Demandes reçues ce mois-ci (${stats.lastMonthSamePeriod} à la même date le mois dernier)` },
        { label: 'À répondre', value: String(stats.toReply), href: '/admin/demandes?status=NOUVEAU', title: 'Nouvelles demandes à traiter', alert: stats.toReply > 0 },
        { label: 'À relancer', value: String(stats.toFollowUp), href: '/admin/demandes?suivi=relance', title: 'Devis envoyés depuis plus de 7 jours sans réponse', alert: stats.toFollowUp > 0 },
        { label: 'Départs 60 j', value: String(stats.departures), href: '/admin/planning', title: 'Départs prévus dans les 60 prochains jours' },
        { label: 'Conversion', value: stats.conversion === null ? '—' : `${stats.conversion} %`, href: '/admin/dashboard', title: `Taux de conversion : ${stats.confirmed} confirmé(s) / ${stats.decided} décidé(s)` },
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
          <nav aria-label="Chiffres clés" className="admin-ticker relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%-16px),transparent)]">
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
          <nav aria-label="Chiffres clés" className="flex items-center gap-1">
            {statLinks()}
          </nav>
        )}
      </div>
    </>
  )
}
