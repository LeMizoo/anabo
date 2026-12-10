import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { sanityClient } from '@/lib/sanity'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { effectivePromotionPercent, getPromotionRates, promotionsQuery, PROMOTION_MAX_PERCENT, PROMOTION_MIN_PERCENT, type SanityPromotion } from '@/lib/marketing'
import { formatTimestamp } from '@/lib/datetime'
import { prisma } from '@/lib/prisma'
import { savePromotionRate } from './actions'
import { fromSpecialPrice } from '@/lib/promo-pricing'
import { formatAmount } from '@/lib/payment-settings'

const CIRCUIT_NAMES: Record<string, string> = {
  'sud-et-rn7': 'Sud et RN7', 'circuit-safari-en-voiture': 'Nature et faune', 'baobab-et-tsingy': 'Baobab et Tsingy', 'voyage-hors-route-et-baobabs': 'Grand Sud', 'circuit-nord-et-nosibe': 'Nord et Nosy Be', 'birding-tour': 'Observation des oiseaux', 'cote-est-et-lemuriens': 'Côte Est', 'lemuriens-et-circuit-vers-l-est': 'Andasibe', 'train-manakara': 'Train Manakara', 'ampefy-et-la-campagne': 'Ampefy',
}

export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ ok?: string; erreur?: string }> }

const KIND: Record<string, string> = { special: 'Offre spéciale', discount: 'Réduction', package: 'Forfait', seasonal: 'Saisonnière' }

export default async function PromotionsAdminPage({ searchParams }: Props) {
  const session = await auth()
  if (!session) redirect('/admin/login')
  const isSuperAdmin = (session.user as { role?: string })?.role === 'SUPER_ADMIN'
  if (!isSuperAdmin) redirect('/admin/dashboard')
  const { ok, erreur } = await searchParams
  const [promotions, rates, tableReady] = await Promise.all([
    sanityClient.fetch<SanityPromotion[]>(promotionsQuery, {}, { cache: 'no-store' }).catch(() => []),
    getPromotionRates(),
    prisma.promotionRate.count().then(() => true).catch(() => false),
  ])
  // Métadonnées en lecture brute : fonctionne avant comme après la migration 0018.
  const rows = tableReady
    ? await prisma.$queryRawUnsafe<{ promotionId: string; updatedBy: string | null; updatedAt: Date }[]>('SELECT `promotionId`, `updatedBy`, `updatedAt` FROM `PromotionRate`').catch(() => [])
    : []
  const updated = new Map(rows.map((r) => [r.promotionId, r]))
  const vehicles = await prisma.vehicleType.findMany({ where: { active: true, pricePerDay: { gt: 0 } }, orderBy: { pricePerDay: 'asc' }, select: { code: true, name: true, pricePerDay: true, currency: true } }).catch(() => [])
  // Aperçu du tarif spécial par circuit (durée de programme la plus courte, véhicule le moins cher)
  const previews = new Map<string, { slug: string; normal: number; special: number; days: number; vehicleName: string; currency: string }[]>()
  for (const promotion of promotions) {
    const rate = rates.get(promotion._id)
    const settings = { percent: effectivePromotionPercent(rate?.percent ?? 10), specialRates: rate?.specialRates ?? {} }
    const slugs = (promotion.circuits || []).slice(0, 4)
    const items = []
    for (const slug of slugs) {
      const preview = await fromSpecialPrice(settings, slug)
      if (preview) items.push({ slug, ...preview })
    }
    previews.set(promotion._id, items)
  }
  const today = new Date().toISOString().slice(0, 10)

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Promotions</h1>
        <p className="mt-1 text-sm text-gray-500">
          Le contenu des offres (titre, texte, visuel, circuits, dates) se rédige dans Sanity Studio, rubrique « Promotion ».
          Ici, vous réglez la réduction ({PROMOTION_MIN_PERCENT} à {PROMOTION_MAX_PERCENT} %) ou des tarifs promotionnels par véhicule, l’affichage « dès X € » et l’activation. Le tarif spécial est calculé automatiquement dans l’estimation des devis pour les circuits de l’offre. Une offre n’apparaît sur le site
          que si elle est publiée dans Sanity, active ici et dans ses dates.
        </p>
        <p className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-950">
          <strong>Réduction autorisée : de {PROMOTION_MIN_PERCENT} à {PROMOTION_MAX_PERCENT} % seulement.</strong> Elle s’applique à la location du véhicule et à l’indemnité du chauffeur, jamais au carburant.
        </p>
      </div>
      {ok && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{ok}</p>}
      {erreur && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{erreur}</p>}
      {!tableReady && (
        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
          Exécutez d’abord le script <code>0017_promotion_rates_phpmyadmin.sql</code> dans phpMyAdmin pour activer les réglages.
        </p>
      )}
      {promotions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">
          Aucune promotion publiée. Créez-en une dans Sanity Studio (rubrique « Promotion »), publiez-la, puis réglez sa réduction ici.
        </div>
      ) : (
        <ul className="space-y-4">
          {promotions.map((promotion) => {
            const rate = rates.get(promotion._id)
            const row = updated.get(promotion._id)
            const expired = promotion.endDate && promotion.endDate < today
            const upcoming = promotion.startDate && promotion.startDate > today
            const live = rate?.active && !expired && !upcoming
            return (
              <li key={promotion._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900">{promotion.internalName || promotion.fr?.title || 'Promotion'}</p>
                    <p className="mt-0.5 text-sm text-gray-600">{promotion.fr?.title}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {KIND[promotion.kind || 'discount']} · {promotion.circuits?.length ? `${promotion.circuits.length} circuit(s)` : 'tous les circuits'}
                      {promotion.startDate || promotion.endDate ? ` · du ${promotion.startDate || '…'} au ${promotion.endDate || '…'}` : ' · sans date limite'}
                      {promotion.showPercent ? ' · pourcentage affiché sur le site' : ' · affiché « Tarif spécial » (pourcentage interne)'}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${live ? 'bg-green-100 text-green-800' : expired ? 'bg-gray-100 text-gray-600' : 'bg-amber-100 text-amber-900'}`}>
                    {live ? `En ligne · −${effectivePromotionPercent(rate?.percent ?? 0)} %` : expired ? 'Terminée' : upcoming ? 'À venir' : 'Désactivée'}
                  </span>
                </div>
                {rate && rate.percent > PROMOTION_MAX_PERCENT && (
                  <p role="alert" className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                    Réduction enregistrée : {rate.percent} %. Elle est appliquée à {PROMOTION_MAX_PERCENT} % maximum : cliquez sur « Enregistrer » pour confirmer {PROMOTION_MAX_PERCENT} % ou choisir une autre valeur.
                  </p>
                )}
                <form action={savePromotionRate} className="mt-4 flex flex-wrap items-end gap-4">
                  <input type="hidden" name="promotionId" value={promotion._id} />
                  <label className="text-sm font-medium text-gray-700">
                    Réduction (%)
                    <input
                      type="number"
                      name="percent"
                      min={PROMOTION_MIN_PERCENT}
                      max={PROMOTION_MAX_PERCENT}
                      step={1}
                      required
                      defaultValue={rate ? Math.max(PROMOTION_MIN_PERCENT, effectivePromotionPercent(rate.percent)) : 10}
                      disabled={!tableReady}
                      className="mt-1 block w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="flex items-center gap-2 pb-2 text-sm text-gray-800">
                    <input type="checkbox" name="active" defaultChecked={rate?.active ?? false} disabled={!tableReady} className="h-4 w-4 accent-[#D2540F]" />
                    Active sur le site
                  </label>
                  <details className="group w-full rounded-lg border border-gray-200 p-3" open={Object.keys(rate?.specialRates ?? {}).length > 0 || !!rate?.showSpecialPrice}>
                    <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wide text-gray-500">Tarifs promotionnels par jour (facultatif)<span aria-hidden="true" className="transition group-open:rotate-180">▾</span></summary>
                    <div className="mt-2">
                    <p className="mb-2 text-xs text-gray-500">Remplace le prix journalier du véhicule (voyage et retour à vide). Laisser vide pour appliquer la réduction en pourcentage. L’indemnité du chauffeur et le carburant ne changent pas.</p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {vehicles.map((vehicle) => (
                        <label key={vehicle.code} className="text-sm text-gray-700">
                          {vehicle.name} <span className="text-xs text-gray-500">(normal {vehicle.pricePerDay} {vehicle.currency}/j)</span>
                          <input type="number" name={`rate:${vehicle.code}`} min={1} max={vehicle.pricePerDay - 1} step={1} defaultValue={rate?.specialRates[vehicle.code] ?? ''} disabled={!tableReady} placeholder="—" className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
                        </label>
                      ))}
                    </div>
                    <label className="mt-3 flex items-center gap-2 text-sm text-gray-800">
                      <input type="checkbox" name="showSpecialPrice" defaultChecked={rate?.showSpecialPrice ?? false} disabled={!tableReady} className="h-4 w-4 accent-[#D2540F]" />
                      Afficher « Tarif spécial dès X € » sur le site
                    </label>
                    </div>
                  </details>
                  <FormSubmitButton label="Enregistrer" pendingLabel="Enregistrement…" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
                </form>
                {(previews.get(promotion._id) || []).length > 0 && (
                  <div className="mt-4 rounded-lg bg-gray-50 p-3 text-sm">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">Aperçu du tarif spécial (réglages enregistrés)</p>
                    <ul className="space-y-1">
                      {(previews.get(promotion._id) || []).map((p) => (
                        <li key={p.slug} className="text-gray-700">
                          {CIRCUIT_NAMES[p.slug] || p.slug} · {p.days} j · {p.vehicleName} :{' '}
                          <strong className="text-accent">{formatAmount(p.special, p.currency)}</strong>{' '}
                          <span className="text-gray-500 line-through">{formatAmount(p.normal, p.currency)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {row && <p className="mt-2 text-xs text-gray-500">Modifié le {formatTimestamp(row.updatedAt, 'fr')}{row.updatedBy ? ` par ${row.updatedBy}` : ''}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
