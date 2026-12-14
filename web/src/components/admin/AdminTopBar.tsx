import Link from 'next/link'
import { currentSeason, SEASON_COLORS } from '@/lib/season'
import type { AdminHeaderStats } from '@/lib/admin-header-stats'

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
        { label: 'Ce mois-ci', value: String(stats.thisMonth), href: '/admin/demandes', title: 'Demandes reçues ce mois-ci' },
        { label: 'À répondre', value: String(stats.toReply), href: '/admin/demandes?status=NOUVEAU', title: 'Nouvelles demandes à traiter', alert: stats.toReply > 0 },
        { label: 'À relancer', value: String(stats.toFollowUp), href: '/admin/demandes?suivi=relance', title: 'Devis envoyés depuis plus de 7 jours sans réponse', alert: stats.toFollowUp > 0 },
        { label: 'Départs 60 j', value: String(stats.departures), href: '/admin/planning', title: 'Départs prévus dans les 60 prochains jours' },
        { label: 'Conversion', value: stats.conversion === null ? '—' : `${stats.conversion} %`, href: '/admin/dashboard', title: `Taux de conversion : ${stats.confirmed} confirmé(s) / ${stats.decided} décidé(s)` },
      ]
    : []

  const content = (
    <>
      {seasonChip}
      {items.length > 0 && (
        <nav aria-label="Chiffres clés" className="flex items-center gap-1">
          {items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              title={item.title}
              className={`inline-flex shrink-0 items-baseline gap-1.5 rounded-md px-2.5 py-1 text-xs transition hover:bg-white/10 ${item.alert ? 'text-orange-300' : 'text-white/70'}`}
            >
              {item.label}
              <strong className={`text-sm font-bold ${item.alert ? 'text-orange-300' : 'text-white'}`}>{item.value}</strong>
            </Link>
          ))}
        </nav>
      )}
    </>
  )

  return (
    <>
      {/* Téléphone : sous la barre du menu (h-14), fixe */}
      <div className="fixed inset-x-0 top-14 z-30 flex h-10 items-center gap-2 overflow-x-auto whitespace-nowrap border-b border-white/10 bg-ink px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-white shadow-md md:hidden print:hidden">
        {content}
      </div>
      {/* Ordinateur : collée en haut de la zone de contenu */}
      <div className="sticky top-0 z-40 -mx-8 -mt-8 mb-6 hidden h-11 items-center justify-between gap-4 overflow-x-auto whitespace-nowrap border-b border-white/10 bg-ink px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden text-white shadow-md md:flex print:hidden">
        {content}
      </div>
    </>
  )
}
