
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getCurrentAdmin } from '@/lib/admin-access'
import { deleteFleetVehicle, saveFleetVehicle, toggleFleetVehicle } from '@/app/admin/(protected)/chauffeurs/actions'
import { prisma } from '@/lib/prisma'
import { sanityClient } from '@/lib/sanity'
import {
  deactivateVehicleType,
  deleteEmptyReturnRule,
  saveCircuitDistance,
  saveCircuitDurations,
  saveEmptyReturnRule,
  saveFuelPricingSettings,
  saveVehicleType,
} from '@/app/admin/(protected)/prix/actions'
import { DriversSection } from './DriversSection'
import { getCircuitDistanceInfo, hasSanityWriteToken, type CircuitDistanceInfo } from '@/lib/circuit-distance'
import { DEFAULT_EMPTY_RETURN_RULES, splitList } from '@/lib/trip-pricing'

export const dynamic = 'force-dynamic'

import { SeasonMark } from '@/components/ui/SeasonMark'
import { isComingSoon as isComingSoonIn } from '@/lib/coming-soon'
import { getCatalog } from '@/lib/content'
const input =
  'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-accent focus:outline-none focus:ring-2 focus:ring-blue-100'

const button =
  'rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft'

const seasons = [
  { value: 'DRY', label: 'Saison sèche (avril à octobre)' },
  { value: 'RAINY', label: 'Saison des pluies (novembre à mars)' },
] as const

const roadConditions = [
  { value: 'GOOD', label: 'Bon' },
  { value: 'MEDIUM', label: 'Moyen' },
  { value: 'DIFFICULT', label: 'Difficile' },
] as const

const currencies = [
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'MGA', label: 'MGA — Ariary' },
  { value: 'USD', label: 'USD — Dollar US' },
  { value: 'GBP', label: 'GBP — Livre sterling' },
]

type Tab = 'vehicules' | 'chauffeurs' | 'durees' | 'retours'
type Props = { searchParams: Promise<{ onglet?: string; circuit?: string; ok?: string; erreur?: string; vehicule?: string; new?: string; temporaire?: string; modifier?: string }> }


type FleetUnit = { id: string; vehicleTypeCode: string; registration: string; nickname: string | null; defaultDriverId: string | null; active: boolean; notes: string | null }
type FleetDriver = { id: string; name: string; active: boolean; isTemporary: boolean }
const fleetInput = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900'

function UnitFields({ code, unit, drivers }: { code: string; unit?: FleetUnit; drivers: FleetDriver[] }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {unit && <input type="hidden" name="id" value={unit.id} />}
      <input type="hidden" name="vehicleTypeCode" value={code} />
      <input type="hidden" name="returnTo" value={`/admin/parc#categorie-${code}`} />
      <label className="text-sm font-medium text-gray-700">
        Immatriculation *
        <input name="registration" required maxLength={30} placeholder="1234 TBA" defaultValue={unit?.registration || ''} className={`${fleetInput} font-mono uppercase`} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Chauffeur titulaire
        <select name="defaultDriverId" defaultValue={unit?.defaultDriverId || ''} className={fleetInput}>
          <option value="">— Aucun —</option>
          {drivers.filter((d) => d.active || d.id === unit?.defaultDriverId).map((d) => <option key={d.id} value={d.id}>{d.name}{d.isTemporary ? ' (renfort)' : ''}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium text-gray-700">
        Surnom (facultatif)
        <input name="nickname" maxLength={80} placeholder="Le blanc, n° 2…" defaultValue={unit?.nickname || ''} className={fleetInput} />
      </label>
      <label className="text-sm font-medium text-gray-700">
        Notes (entretien, assurance…)
        <input name="notes" maxLength={5000} defaultValue={unit?.notes || ''} className={fleetInput} />
      </label>
    </div>
  )
}

/** Véhicules d'une catégorie : un bloc repliable par véhicule, plus un emplacement « à renseigner » par véhicule prévu. */
function CategoryFleet({ vehicle, units, drivers, driverNameOf, openId }: {
  vehicle: { code: string; name: string; fleetCount: number }
  units: FleetUnit[]
  drivers: FleetDriver[]
  driverNameOf: Map<string, string>
  openId?: string
}) {
  const activeUnits = units.filter((u) => u.active)
  const missing = Math.max(0, vehicle.fleetCount - activeUnits.length)
  const toFill = activeUnits.length < vehicle.fleetCount
  return (
    <details id={`categorie-${vehicle.code}`} className="group/fleet mt-3 scroll-mt-24 rounded-lg border border-blue-100 bg-blue-50/50" open={toFill || units.some((u) => u.id === openId)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold text-blue-950">
        <span className="flex-1">
          Véhicules de cette catégorie : {activeUnits.length} / {vehicle.fleetCount} renseigné(s)
          {missing > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{missing} à renseigner</span>}
        </span>
        <span className="text-xs font-medium text-blue-700 group-open/fleet:hidden">Afficher</span>
        <span className="hidden text-xs font-medium text-blue-700 group-open/fleet:inline">Masquer</span>
        <span aria-hidden="true" className="text-blue-700 transition group-open/fleet:rotate-180">▾</span>
      </summary>
      <div className="space-y-2 border-t border-blue-100 p-3">
        {units.map((u, i) => (
          <details key={u.id} className={`group/unit rounded-lg border border-gray-200 bg-white ${u.active ? '' : 'opacity-60'}`} open={u.id === openId}>
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-sm">
              <span className="font-semibold text-gray-900">🚙 Véhicule {i + 1} · <span className="font-mono">{u.registration}</span>{u.nickname ? <span className="font-normal text-gray-600"> ({u.nickname})</span> : null}</span>
              <span className={u.defaultDriverId ? 'text-gray-600' : 'text-orange-700'}>· {u.defaultDriverId ? `titulaire ${driverNameOf.get(u.defaultDriverId) || '?'}` : 'sans titulaire'}</span>
              {!u.active && <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">Inactif</span>}
              <span aria-hidden="true" className="ml-auto text-gray-500 transition group-open/unit:rotate-180">▾</span>
            </summary>
            <div className="border-t border-gray-100 p-3">
              <form action={saveFleetVehicle} className="space-y-3">
                <UnitFields code={vehicle.code} unit={u} drivers={drivers} />
                <button className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft">Enregistrer</button>
              </form>
              <div className="mt-3 flex flex-wrap gap-3 border-t border-gray-100 pt-3 text-sm">
                <form action={toggleFleetVehicle}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="returnTo" value={`/admin/parc#categorie-${vehicle.code}`} />
                  <button className="font-medium text-gray-700 hover:underline">{u.active ? 'Désactiver (vendu, en panne…)' : 'Réactiver'}</button>
                </form>
                <form action={deleteFleetVehicle}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="returnTo" value={`/admin/parc#categorie-${vehicle.code}`} />
                  <button className="font-medium text-red-700 hover:underline">Supprimer</button>
                </form>
              </div>
            </div>
          </details>
        ))}
        {Array.from({ length: missing }, (_, k) => (
          <details key={`new-${k}`} className="group/unit rounded-lg border border-dashed border-amber-300 bg-white" open={k === 0 && units.length === 0}>
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm">
              <span className="font-semibold text-amber-900">🚙 Véhicule {units.length + k + 1} · à renseigner</span>
              <span aria-hidden="true" className="ml-auto text-gray-500 transition group-open/unit:rotate-180">▾</span>
            </summary>
            <form action={saveFleetVehicle} className="space-y-3 border-t border-gray-100 p-3">
              <UnitFields code={vehicle.code} drivers={drivers} />
              <button className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft">Enregistrer ce véhicule</button>
            </form>
          </details>
        ))}
        {missing === 0 && (
          <p className="text-xs text-blue-900">Pour ajouter un véhicule, augmentez « Véhicules dans la flotte » puis enregistrez la catégorie.</p>
        )}
      </div>
    </details>
  )
}

/** Parc et chauffeurs : titre, messages et onglets, communs à tous les onglets. */
function ParcHeader({ tab, tabs, ok, erreur }: { tab: Tab; tabs: { key: Tab; label: string; short: string; count: string }[]; ok?: string; erreur?: string }) {
  return (
    <>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-800">Administration</p>
        <h1 className="mt-1 text-3xl font-bold text-gray-900">Parc et chauffeurs</h1>
        <p className="mt-2 max-w-3xl text-gray-600">
          {tabs.length > 1
            ? 'Véhicules (catégories, prix, immatriculations), chauffeurs, durées des circuits et retours à vide, réunis sur une seule page.'
            : 'Les chauffeurs-guides, permanents et renforts, et les véhicules de la flotte.'}
        </p>
      </header>

      {ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">{ok}</p>}
      {erreur && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{erreur}</p>}

      {tabs.length > 1 && (
        /* Onglets : barre segmentée de colonnes égales, toujours sur une ligne (libellés courts sur mobile). */
        <nav aria-label="Rubriques" className="sticky top-24 short:top-14 z-30 -mx-4 border-b border-gray-200 bg-gray-50/95 px-4 py-2 shadow-sm backdrop-blur md:top-11 md:mx-0 md:px-0 md:shadow-none">
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-gray-200/70 p-1 sm:gap-1.5">
            {tabs.map((t) => (
              <Link
                key={t.key}
                href={`/admin/parc${t.key === 'vehicules' ? '' : `?onglet=${t.key}`}`}
                aria-current={tab === t.key ? 'page' : undefined}
                title={t.label}
                className={`flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1.5 text-center text-xs font-semibold leading-tight transition sm:flex-row sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                  tab === t.key ? 'bg-ink text-white shadow-sm' : 'text-gray-700 hover:bg-white'
                }`}
              >
                <span className="max-w-full truncate lg:hidden">{t.short}</span>
                <span className="hidden truncate lg:inline">{t.label}</span>
                {t.count && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none sm:px-2 sm:text-xs ${tab === t.key ? 'bg-white/20 text-white' : t.count === '!' ? 'bg-amber-100 text-amber-800' : 'bg-white text-gray-600'}`}>
                    {t.count}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </>
  )
}

const TAB_LABELS: { key: Tab; label: string; short: string }[] = [
  { key: 'vehicules', label: 'Véhicules', short: 'Véhicules' },
  { key: 'chauffeurs', label: 'Chauffeurs', short: 'Chauffeurs' },
  { key: 'durees', label: 'Durées et distances', short: 'Durées' },
  { key: 'retours', label: 'Retours à vide', short: 'Retours' },
]

export default async function ParcPage({ searchParams }: Props) {
  const params = await searchParams
  // Rôle relu en base (comme le menu) : un changement de rôle s'applique tout de suite.
  const me = await getCurrentAdmin()
  if (!me) redirect('/admin/login')
  const role = me.role
  if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') redirect('/admin/dashboard')
  const isSuperAdmin = role === 'SUPER_ADMIN'
  // L'Admin ne voit que l'onglet Chauffeurs ; les prix restent réservés au Super admin.
  const requested = TAB_LABELS.find((t) => t.key === params.onglet)?.key || 'vehicules'
  const tab: Tab = isSuperAdmin ? requested : 'chauffeurs'

  if (tab === 'chauffeurs') {
    const driverCount = isSuperAdmin ? await prisma.driver.count({ where: { active: true } }) : 0
    return (
      <div className="mx-auto max-w-6xl space-y-8">
        <ParcHeader
          tab={tab}
          tabs={isSuperAdmin ? TAB_LABELS.map((t) => ({ ...t, count: t.key === 'chauffeurs' ? `${driverCount}` : '' })) : TAB_LABELS.filter((t) => t.key === 'chauffeurs').map((t) => ({ ...t, count: '' }))}
          ok={params.ok}
          erreur={params.erreur}
        />
        <DriversSection params={params} isSuperAdmin={isSuperAdmin} />
      </div>
    )
  }

  const [vehicles, durations] = await Promise.all([
    prisma.vehicleType.findMany({
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    }),
    prisma.circuitDuration.findMany({
      orderBy: [
        { circuitSlug: 'asc' },
        { season: 'asc' },
        { roadCondition: 'asc' },
      ],
    }),
  ])

  let fuelSettings: {
    pricePerLitreMGA: number
    averageConsumptionLPer100Km: number
    mgaPerEur: number | null
  } | null = null
  let fuelSettingsUnavailable = false
  try {
    const storedFuelSettings = await prisma.fuelPricingSettings.findUnique({
      where: { id: 'default' },
      select: { pricePerLitreMGA: true, averageConsumptionLPer100Km: true, mgaPerEur: true },
    })
    fuelSettings = storedFuelSettings
      ? {
          pricePerLitreMGA: storedFuelSettings.pricePerLitreMGA,
          averageConsumptionLPer100Km: Number(storedFuelSettings.averageConsumptionLPer100Km),
          mgaPerEur: storedFuelSettings.mgaPerEur,
        }
      : null
  } catch (error) {
    fuelSettingsUnavailable = true
    console.error('[admin/prix] Paramètres carburant indisponibles :', error)
  }

  // Véhicules de la flotte, un par immatriculation, saisis sous chaque catégorie. null : migration 0024 absente.
  let units: Awaited<ReturnType<typeof prisma.fleetVehicle.findMany>> | null = null
  try {
    units = await prisma.fleetVehicle.findMany({ orderBy: [{ active: 'desc' }, { createdAt: 'asc' }] })
  } catch {
    units = null
  }
  const fleetDrivers = await prisma.driver.findMany({ orderBy: [{ active: 'desc' }, { isTemporary: 'asc' }, { name: 'asc' }], select: { id: true, name: true, active: true, isTemporary: true } })
  const driverNameOf = new Map(fleetDrivers.map((d) => [d.id, d.name]))
  const fleetTotal = vehicles.filter((v) => v.active).reduce((sum, v) => sum + v.fleetCount, 0)

  const contentCatalog = await getCatalog()
  const isComingSoon = (slug: string) => isComingSoonIn(contentCatalog, slug)
  let catalogueAvailable = true
  let catalogue: { slug: string; title: string; language?: string }[] = []

  try {
    const pages = await sanityClient.fetch<
      { slug: string; title: string; language?: string }[]
    >(
      `*[_type == "page" && pageType in ["circuit", "custom-trip"] && defined(slug.current)]{
        "slug": slug.current,
        title,
        language
      } | order(title asc)`,
    )

    const bySlug = new Map<
      string,
      { slug: string; title: string; language?: string }
    >()

    for (const page of [...pages].sort(
      (a, b) =>
        Number(b.language === 'fr') - Number(a.language === 'fr'),
    )) {
      if (page.slug && !bySlug.has(page.slug)) {
        bySlug.set(page.slug, page)
      }
    }

    catalogue = [...bySlug.values()]
  } catch (error) {
    catalogueAvailable = false
    console.error(
      '[admin/prix] Impossible de récupérer les circuits Sanity :',
      error,
    )
  }

  const circuitMap = new Map(
    catalogue.map((circuit) => [circuit.slug, circuit]),
  )

  for (const duration of durations) {
    if (!circuitMap.has(duration.circuitSlug)) {
      circuitMap.set(duration.circuitSlug, {
        slug: duration.circuitSlug,
        title: duration.circuitSlug,
      })
    }
  }

  const circuits = [...circuitMap.values()].sort((a, b) =>
    a.title.localeCompare(b.title),
  )

  // ---------- Retours à vide ----------
  type RuleRow = { id: string; label: string; days: number; ferryDays: number | null; returnDistanceKm: number | null; ferryDistanceKm: number | null; circuitSlugs: string; regionValues: string; keywords: string | null; active: boolean; sortOrder: number }
  let emptyReturnRules: RuleRow[] | null = null
  try {
    emptyReturnRules = await prisma.emptyReturnRule.findMany({ orderBy: [{ sortOrder: 'asc' }, { label: 'asc' }] })
  } catch (error) {
    emptyReturnRules = null
    console.error('[admin/prix] Règles ou distances de retour indisponibles :', error)
  }

  // Régions proposées dans le formulaire « voyage sur mesure » (valeurs par langue).
  const regionOptions = new Map<string, string[]>()
  // Position de chaque région dans la liste de sa langue (FR, EN, IT sont dans le même ordre dans Sanity).
  const regionPosition = new Map<string, number>()
  try {
    const trips = await sanityClient.fetch<{ language?: string; regions?: { value?: string; title?: string }[] }[]>(
      `*[_type == "page" && pageType == "custom-trip" && !(_id in path("drafts.**"))]{ language, "regions": modules[_type == "customQuoteBlock"][0].regions[]{ value, title } }`,
    )
    for (const trip of trips) {
      for (const [index, r] of (trip.regions || []).entries()) {
        if (!r.value) continue
        if (!regionPosition.has(r.value)) regionPosition.set(r.value, index)
        const list = regionOptions.get(r.value) || []
        list.push(`${(trip.language || '').toUpperCase()} : ${r.title || r.value}`)
        regionOptions.set(r.value, list)
      }
    }
  } catch (error) {
    console.error('[admin/prix] Régions du sur-mesure indisponibles :', error)
  }
  const circuitOptions = circuits.filter((c) => c.slug !== 'sur-mesure')

  // Régions du voyage sur mesure regroupées : une case par région (valeurs FR/EN/IT ensemble, libellé français).
  const regionGroups: { pos: number; label: string; values: string[] }[] = []
  for (const [value, labels] of regionOptions.entries()) {
    const pos = regionPosition.get(value) ?? -1
    const fr = labels.find((l) => l.startsWith('FR : '))?.slice(5)
    let g = regionGroups.find((x) => x.pos === pos)
    if (!g || pos < 0) { g = { pos, label: '', values: [] }; regionGroups.push(g) }
    g.values.push(value)
    if (fr) g.label = fr
    else if (!g.label) g.label = labels[0]?.replace(/^\w+ : /, '') || value
  }


  // Onglet « Durées » : un seul circuit affiché à la fois.
  const durationCount = (slug: string) => durations.filter((d) => d.circuitSlug === slug).length
  const selectedCircuit = circuits.find((c) => c.slug === params.circuit)?.slug || circuits[0]?.slug || ''
  const configuredCircuits = circuits.filter((c) => durationCount(c.slug) > 0).length
  let distanceInfo: CircuitDistanceInfo | null = null
  if (tab === 'durees' && selectedCircuit && selectedCircuit !== 'sur-mesure') {
    try {
      distanceInfo = await getCircuitDistanceInfo(selectedCircuit)
    } catch (error) {
      console.error('[admin/parc] Distance du circuit indisponible :', error)
    }
  }
  const canWriteSanity = hasSanityWriteToken()
  const tabs: { key: Tab; label: string; short: string; count: string }[] = [
    { key: 'vehicules', label: 'Véhicules', short: 'Véhicules', count: `${vehicles.filter((v) => v.active).length}` },
    { key: 'chauffeurs', label: 'Chauffeurs', short: 'Chauffeurs', count: `${fleetDrivers.filter((d) => d.active).length}` },
    { key: 'durees', label: 'Durées et distances', short: 'Durées', count: `${configuredCircuits}/${circuits.length}` },
    { key: 'retours', label: 'Retours à vide', short: 'Retours', count: emptyReturnRules ? `${emptyReturnRules.filter((r) => r.active).length}` : '!' },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <ParcHeader tab={tab} tabs={tabs} ok={params.ok} erreur={params.erreur} />

      {/* ONGLET : VÉHICULES */}
      {tab === 'vehicules' && (
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Véhicules
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Une ligne par <strong>catégorie</strong> de véhicule, commune à tous les circuits (flotte actuelle : {fleetTotal} véhicule(s)).
            Indiquez le nombre de véhicules dans « Véhicules dans la flotte », puis dépliez « Véhicules de cette catégorie » pour
            renseigner chacun : immatriculation et chauffeur titulaire. Ne créez pas de deuxième ligne pour une même catégorie.
          </p>
        </div>

        <form action={saveFuelPricingSettings} className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="mb-3">
            <h3 className="font-semibold text-amber-950">Carburant (compris dans le prix)</h3>
            <p className="mt-1 text-sm text-amber-900">
              Une journée = location du véhicule + indemnité du chauffeur (30 €) : c’est la part A. Le carburant (part B) s’y ajoute : total du devis = A + B. Distance = distances des circuits choisis (champ Sanity « Distance totale du circuit ») + distance du retour à vide + 200 km par circuit pour les visites et déplacements locaux.
            </p>
            {fuelSettingsUnavailable && (
              <p className="mt-2 text-sm font-medium text-red-800">
                Paramètres non disponibles : exécutez d’abord les migrations 0014 et 0023 dans phpMyAdmin.
              </p>
            )}
            {!fuelSettingsUnavailable && !fuelSettings && (
              <p className="mt-2 text-sm font-medium text-amber-900">
                Valeurs initiales proposées : 4 200 MGA/L et 16 L/100 km. Enregistrez-les pour activer le calcul.
              </p>
            )}
          </div>
          {fuelSettings && !fuelSettings.mgaPerEur && (
            <p className="mb-3 rounded-lg bg-white p-2 text-sm font-semibold text-red-800">
              Taux « 1 € = … Ar » vide : le carburant n’est pas encore ajouté aux devis en euros.
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:items-end">
            <label className="text-sm font-medium text-gray-700">
              Prix du litre (MGA)
              <input
                className={input}
                name="pricePerLitreMGA"
                type="number"
                min="1"
                max="1000000"
                step="1"
                defaultValue={fuelSettings?.pricePerLitreMGA ?? 4200}
                required
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Consommation moyenne (L/100 km)
              <input
                className={input}
                name="averageConsumptionLPer100Km"
                type="number"
                min="0.01"
                max="100"
                step="0.01"
                defaultValue={fuelSettings?.averageConsumptionLPer100Km ?? 16}
                required
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Taux fixe : 1 € = … Ar
              <input
                className={input}
                name="mgaPerEur"
                type="number"
                min="1"
                max="1000000"
                step="1"
                inputMode="numeric"
                placeholder="À renseigner"
                defaultValue={fuelSettings?.mgaPerEur ?? ''}
              />
            </label>
            <button className={button}>Enregistrer les paramètres carburant</button>
          </div>
        </form>

        <div className="space-y-4">
          {vehicles.map((vehicle) => (
            <article
              key={vehicle.id}
              className="rounded-xl border border-gray-200 p-4"
            >
              <form
                action={saveVehicleType}
                className="grid grid-cols-2 gap-3 xl:grid-cols-7 xl:items-end"
              >
                <input
                  type="hidden"
                  name="id"
                  value={vehicle.id}
                />

                <label className="text-sm font-medium text-gray-700">
                  Code interne
                  <input
                    className={input}
                    name="code"
                    defaultValue={vehicle.code}
                    maxLength={120}
                    required
                  />
                </label>

                <label className="col-span-2 text-sm font-medium text-gray-700 xl:col-span-1">
                  Catégorie
                  <input
                    className={input}
                    name="name"
                    defaultValue={vehicle.name}
                    maxLength={120}
                    required
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Places
                  <input
                    className={input}
                    name="capacity"
                    type="number"
                    min="1"
                    max="100"
                    defaultValue={vehicle.capacity}
                    required
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Véhicules dans la flotte
                  <input
                    className={input}
                    name="fleetCount"
                    type="number"
                    min={units ? units.filter((u) => u.active && u.vehicleTypeCode === vehicle.code).length : 0}
                    max="500"
                    defaultValue={vehicle.fleetCount}
                    required
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Prix par jour
                  <input
                    className={input}
                    name="pricePerDay"
                    type="number"
                    min="0"
                    step="1"
                    defaultValue={vehicle.pricePerDay}
                    required
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Devise
                  <select
                    className={input}
                    name="currency"
                    defaultValue={vehicle.currency}
                  >
                    {currencies.map((currency) => (
                      <option
                        key={currency.value}
                        value={currency.value}
                      >
                        {currency.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="col-span-2 flex flex-wrap items-center gap-3 xl:col-span-1">
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      name="indicativeOnly"
                      defaultChecked={vehicle.indicativeOnly}
                    />
                    Tarif indicatif
                  </label>

                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={vehicle.active}
                    />
                    Actif
                  </label>
                </div>

                <div className="col-span-2 flex flex-wrap gap-2 xl:col-span-7">
                  <button className={button}>
                    Enregistrer
                  </button>
                </div>
              </form>

              {!vehicle.active && (
                <p className="mt-3 text-sm text-amber-700">
                  Cette catégorie est désactivée. Cochez « Actif »
                  pour la réactiver.
                </p>
              )}

              {vehicle.active && (
                <form
                  action={deactivateVehicleType}
                  className="mt-3 border-t border-gray-100 pt-3"
                >
                  <input
                    type="hidden"
                    name="id"
                    value={vehicle.id}
                  />
                  <button
                    className="text-sm font-medium text-red-700 hover:text-red-900"
                  >
                    Désactiver cette catégorie
                  </button>
                </form>
              )}

              {units && (
                <CategoryFleet
                  vehicle={vehicle}
                  units={units.filter((u) => u.vehicleTypeCode === vehicle.code)}
                  drivers={fleetDrivers}
                  driverNameOf={driverNameOf}
                  openId={params.vehicule}
                />
              )}
            </article>
          ))}

          {vehicles.length === 0 && (
            <p className="rounded-lg border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500">
              Aucune catégorie de véhicule enregistrée.
            </p>
          )}
        </div>

        <div className="mt-8 rounded-xl bg-blue-50/70 p-5">
          <h3 className="font-semibold text-gray-900">
            Ajouter une catégorie de véhicule
          </h3>

          <form
            action={saveVehicleType}
            className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-6 xl:items-end"
          >
            <label className="text-sm font-medium text-gray-700">
              Code interne
              <input
                className={input}
                name="code"
                placeholder="4x4"
                maxLength={120}
                required
              />
            </label>

            <label className="col-span-2 text-sm font-medium text-gray-700 xl:col-span-1">
              Catégorie
              <input
                className={input}
                name="name"
                placeholder="4x4"
                maxLength={120}
                required
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Nombre de places
              <input
                className={input}
                name="capacity"
                type="number"
                min="1"
                max="100"
                placeholder="4"
                required
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Véhicules dans la flotte
              <input
                className={input}
                name="fleetCount"
                type="number"
                min="0"
                max="500"
                placeholder="1"
                required
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Prix par jour
              <input
                className={input}
                name="pricePerDay"
                type="number"
                min="0"
                step="1"
                placeholder="0"
                required
              />
            </label>

            <label className="text-sm font-medium text-gray-700">
              Devise
              <select
                className={input}
                name="currency"
                defaultValue="EUR"
              >
                {currencies.map((currency) => (
                  <option
                    key={currency.value}
                    value={currency.value}
                  >
                    {currency.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="col-span-2 flex flex-wrap items-center gap-4 xl:col-span-6">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="indicativeOnly"
                />
                Tarif indicatif uniquement
              </label>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked
                />
                Actif
              </label>

              <button className={button}>
                Ajouter le véhicule
              </button>
            </div>
          </form>
        </div>
      </section>
      )}

      {/* ONGLET : DURÉES DES CIRCUITS */}
      {tab === 'durees' && (
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Durées et distances des circuits
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Configurez une durée minimale et maximale pour chaque
            combinaison de saison et d’état des routes. Ces durées
            sont indicatives ; nous déterminerons la durée finale
            lors du traitement du devis.
          </p>
        </div>

        {!catalogueAvailable && (
          <p className="mb-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Le catalogue Sanity est temporairement indisponible.
            Les circuits déjà configurés en base restent accessibles.
          </p>
        )}

        {circuits.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-500">
            Aucun circuit trouvé dans le catalogue Sanity.
          </p>
        ) : (
          <div className="space-y-6">
            <nav aria-label="Circuit" className="flex flex-wrap gap-2">
              {circuits.map((c) => {
                const n = durationCount(c.slug)
                // Circuits « Bientôt » : fond violet pour les repérer d'un coup d'œil
                const soon = isComingSoon(c.slug)
                const selected = c.slug === selectedCircuit
                return (
                  <Link
                    key={c.slug}
                    href={`/admin/parc?onglet=durees&circuit=${encodeURIComponent(c.slug)}`}
                    aria-current={c.slug === selectedCircuit ? 'true' : undefined}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition ${
                      selected
                        ? soon ? 'border-violet-700 bg-violet-100 font-semibold text-violet-950' : 'border-ink bg-blue-50 font-semibold text-blue-900'
                        : soon ? 'border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {c.title || c.slug}
                    {soon && <span className="rounded bg-violet-600 px-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-white">Bientôt</span>}
                    <span className={`rounded-full px-1.5 text-xs ${n === 6 ? 'bg-green-100 text-green-800' : n === 0 ? 'bg-gray-100 text-gray-500' : 'bg-amber-100 text-amber-800'}`}>
                      {n}/6
                    </span>
                  </Link>
                )
              })}
            </nav>
            {circuits.filter((c) => c.slug === selectedCircuit).map((circuit) => (
              <article
                key={circuit.slug}
                className="overflow-hidden rounded-xl border border-gray-200"
              >
                <div className={`border-b border-gray-200 px-5 py-4 ${isComingSoon(circuit.slug) ? 'bg-violet-50' : 'bg-gray-50'}`}>
                  <h3 className="flex flex-wrap items-center gap-2 font-bold text-gray-900">
                    {circuit.title || circuit.slug}
                    {isComingSoon(circuit.slug) && <span className="rounded bg-violet-600 px-1.5 text-[0.65rem] font-semibold uppercase tracking-wide text-white">Bientôt</span>}
                  </h3>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                    Fiche PDF du circuit (créée automatiquement, téléchargeable par les clients) :
                    {(['fr', 'en', 'it'] as const).map((l) => (
                      <a key={l} href={`/api/fiche-circuit?circuit=${encodeURIComponent(circuit.slug)}&lang=${l}`} target="_blank" rel="noopener" className="rounded border border-gray-300 bg-white px-1.5 font-semibold uppercase text-gray-700 hover:border-ink">{l}</a>
                    ))}
                  </p>
                </div>

                <div id="distance" className="scroll-mt-24 border-b border-gray-200 p-5">
                  <h4 className="font-semibold text-gray-800">Distance du circuit</h4>
                  <p className="mt-1 max-w-2xl text-xs text-gray-500">
                    Kilomètres de route parcourus avec les voyageurs. Sans le retour à vide ni les 200 km de visites : le calcul les ajoute tout seul.
                    Utilisée pour le carburant des devis et du prix « À partir de ».
                  </p>
                  {distanceInfo ? (
                    <>
                      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                        <div className="rounded-lg bg-gray-50 p-3">
                          <dt className="text-xs font-medium text-gray-500">Distance enregistrée (calcul du carburant)</dt>
                          <dd className="mt-0.5 font-semibold text-gray-900">{distanceInfo.totalDistanceKm ? `${distanceInfo.totalDistanceKm} km` : 'Non renseignée : carburant ajouté plus tard dans le devis'}</dd>
                        </div>
                        <div className="rounded-lg bg-gray-50 p-3">
                          <dt className="text-xs font-medium text-gray-500">Chiffres écrits dans les textes du circuit</dt>
                          <dd className="mt-0.5 space-y-0.5 text-gray-900">
                            {distanceInfo.mentions.length === 0 ? <span className="text-gray-500">Aucun chiffre repéré</span> : distanceInfo.mentions.map((m, i) => (
                              <span key={i} className="block"><span className="mr-1 rounded bg-white px-1 text-[11px] font-semibold uppercase text-gray-500">{m.language}</span>{m.text}</span>
                            ))}
                          </dd>
                        </div>
                      </dl>
                      {!canWriteSanity && (
                        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                          Enregistrement indisponible : ajoutez la clé SANITY_API_WRITE_TOKEN dans le .env du serveur, puis redémarrez l’application.
                        </p>
                      )}
                      <form action={saveCircuitDistance} className="mt-3 flex flex-wrap items-end gap-3">
                        <input type="hidden" name="circuitSlug" value={circuit.slug} />
                        <label className="text-xs font-medium text-gray-600">
                          Nouvelle distance (km)
                          <input className={`${input} w-40`} name="distanceKm" type="number" min="1" max="20000" required defaultValue={distanceInfo.totalDistanceKm ?? ''} placeholder="Ex. 1220" disabled={!canWriteSanity} />
                        </label>
                        <label className="flex items-center gap-2 pb-2 text-sm text-gray-700">
                          <input type="checkbox" name="updateTexts" defaultChecked disabled={!canWriteSanity} />
                          Mettre aussi à jour les chiffres écrits (FR, EN, IT)
                        </label>
                        <button className={button} disabled={!canWriteSanity}>Enregistrer la distance</button>
                      </form>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-gray-500">Distance indisponible pour le moment (Sanity ne répond pas).</p>
                  )}
                </div>

                <form action={saveCircuitDurations} className="flex flex-wrap items-end gap-3 border-b border-gray-200 bg-blue-50/40 p-5">
                  <input type="hidden" name="circuitSlug" value={circuit.slug} />
                  <p className="w-full text-sm font-medium text-gray-800">
                    Raccourci : même durée toute l’année et sur toutes les routes ?
                    <span className="block text-xs font-normal text-gray-500">Remplit les 6 cases ci-dessous d’un coup. Vous pourrez ensuite ajuster une saison ou un état des routes.</span>
                  </p>
                  <label className="text-xs font-medium text-gray-600">
                    Minimum (jours)
                    <input className={`${input} w-28`} name="all_min" type="number" min="1" max="365" required placeholder="Ex. 7" />
                  </label>
                  <label className="text-xs font-medium text-gray-600">
                    Maximum (jours)
                    <input className={`${input} w-28`} name="all_max" type="number" min="1" max="365" required placeholder="Ex. 8" />
                  </label>
                  <button className={button}>Appliquer partout</button>
                </form>

                <form
                  action={saveCircuitDurations}
                  className="space-y-5 p-5"
                >
                  <p className="text-sm font-medium text-gray-800">Ou durée par saison et par état des routes :</p>
                  <input
                    type="hidden"
                    name="circuitSlug"
                    value={circuit.slug}
                  />

                  {seasons.map((season) => (
                    <div key={season.value}>
                      <h4 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                        <SeasonMark season={season.value} />
                        {season.label}
                      </h4>

                      <div className="grid gap-3 lg:grid-cols-3">
                        {roadConditions.map((condition) => {
                          const duration = durations.find(
                            (item) =>
                              item.circuitSlug === circuit.slug &&
                              item.season === season.value &&
                              item.roadCondition === condition.value,
                          )

                          const prefix =
                            `${season.value}_${condition.value}`

                          return (
                            <div
                              key={condition.value}
                              className="rounded-lg border border-gray-200 p-3"
                            >
                              <h5 className="mb-3 text-sm font-semibold text-gray-700">
                                Routes : {condition.label}
                              </h5>

                              <div className="grid grid-cols-2 gap-2">
                                <label className="text-xs font-medium text-gray-600">
                                  Minimum (jours)
                                  <input
                                    className={input}
                                    name={`${prefix}_min`}
                                    type="number"
                                    min="1"
                                    max="365"
                                    defaultValue={duration?.minDays ?? ''}
                                    placeholder="Ex. 7"
                                  />
                                </label>

                                <label className="text-xs font-medium text-gray-600">
                                  Maximum (jours)
                                  <input
                                    className={input}
                                    name={`${prefix}_max`}
                                    type="number"
                                    min="1"
                                    max="365"
                                    defaultValue={duration?.maxDays ?? ''}
                                    placeholder="Ex. 8"
                                  />
                                </label>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <p className="max-w-xl text-xs text-gray-500">
                      Laisser les deux champs vides supprime la
                      configuration de cette combinaison.
                      Les autres combinaisons restent inchangées.
                    </p>

                    <button className={button}>
                      Enregistrer les durées
                    </button>
                  </div>
                </form>
              </article>
            ))}
          </div>
        )}
      </section>
      )}

      {/* ONGLET : RETOURS À VIDE */}
      {tab === 'retours' && (
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm" id="retours-a-vide">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">Retours à vide</h2>
          <p className="mt-1 text-sm text-gray-600">
            Quand un voyage se termine loin d’Antananarivo, le véhicule et le chauffeur rentrent à vide. Ces jours de retour
            (location + indemnité chauffeur) et le carburant du retour sont ajoutés automatiquement au devis.
          </p>
          <p className="mt-2 text-sm text-gray-600">
            Pour chaque fin de voyage, il suffit de répondre à 4 questions : <strong>où</strong>, <strong>combien de jours</strong>,{' '}
            <strong>combien de km</strong> et <strong>quels circuits</strong>.
          </p>
        </div>

        {emptyReturnRules === null ? (
          <div className="space-y-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
            <p>
              <strong>Migration à exécuter :</strong> exécutez{' '}
              <code>0009_empty_return_rules_phpmyadmin.sql</code> si la table des règles n’existe pas, puis{' '}
              <code>0014_fuel_estimate_phpmyadmin.sql</code> pour ajouter les distances de retour. En attendant, l’estimation carburant reste à confirmer par Vonjy.
            </p>
            <ul className="list-disc pl-5">
              {DEFAULT_EMPTY_RETURN_RULES.map((r) => (
                <li key={r.id}>
                  {r.label} : {r.days} j{r.ferryDays !== null ? ` (véhicule embarqué : ${r.ferryDays} j)` : ''} —{' '}
                  {r.circuitSlugs.join(', ')} · régions : {r.regionValues.join(', ')}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="space-y-5">
            {(() => {
              // Circuits qu'aucune règle active ne couvre : normal s'ils se terminent à Antananarivo.
              const covered = new Set(emptyReturnRules.filter((r) => r.active).flatMap((r) => splitList(r.circuitSlugs)))
              const free = circuitOptions.filter((c) => !covered.has(c.slug))
              if (!free.length) return null
              return (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-700">
                  <p className="font-medium text-gray-900">Circuits sans retour à vide</p>
                  <p className="mt-0.5 text-xs text-gray-500">C’est normal si le circuit se termine à Antananarivo. Sinon, ajoutez-le à une règle ci-dessous ou créez-en une.</p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {free.map((c) => (
                      <li key={c.slug} className={`rounded-full border px-2.5 py-0.5 text-xs ${isComingSoon(c.slug) ? 'border-violet-200 bg-violet-50 text-violet-900' : 'border-gray-200 bg-white text-gray-700'}`}>
                        {c.title}{isComingSoon(c.slug) ? ' · Bientôt' : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })()}
            {[...emptyReturnRules, null].map((rule) => {
              const ruleCircuits = splitList(rule?.circuitSlugs)
              const ruleRegions = splitList(rule?.regionValues)
              const extraCircuits = ruleCircuits.filter((c) => !circuitOptions.some((o) => o.slug === c))
              const extraRegions = ruleRegions.filter((r) => !regionOptions.has(r))
              const hasAdvanced = !!rule && (rule.ferryDays !== null || rule.ferryDistanceKm !== null || extraCircuits.length > 0 || extraRegions.length > 0 || !!rule.keywords)
              return (
                <details
                  key={rule?.id || 'new'}
                  className={`group rounded-xl border ${rule ? (rule.active ? 'border-gray-200' : 'border-gray-200 bg-gray-50 opacity-80') : 'border-dashed border-blue-300 bg-blue-50/40'}`}
                >
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <span className="font-semibold text-gray-900">{rule ? rule.label : '+ Ajouter une fin de voyage'}</span>
                    {rule && (
                      <span className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 font-semibold text-blue-900">{rule.days} j</span>
                        {rule.returnDistanceKm !== null && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-900">{rule.returnDistanceKm} km</span>}
                        {rule.days > 0 && rule.returnDistanceKm === null && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-900">km à renseigner</span>}
                        {rule.ferryDays !== null && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-900">en bateau : {rule.ferryDays} j</span>}
                        {rule.ferryDays !== null && rule.ferryDays > 0 && rule.ferryDistanceKm === null && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-900">km en bateau à renseigner</span>}
                        <span>{ruleCircuits.length} circuit(s)</span>
                        {!rule.active && <span className="rounded-full bg-gray-200 px-2 py-0.5">désactivée</span>}
                        <span className="text-gray-500 transition group-open:rotate-90">›</span>
                      </span>
                    )}
                  </summary>
                  <div className="border-t border-gray-100 p-5">
                  <form action={saveEmptyReturnRule} className="space-y-5">
                    {rule && <input type="hidden" name="id" value={rule.id} />}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-gray-500">{rule ? 'Modifier' : 'Nouvelle fin de voyage'}</h3>
                      <label className="inline-flex items-center gap-2 text-sm text-gray-700" title="Décochez pour ne plus l’appliquer aux devis, sans la supprimer.">
                        <input type="checkbox" name="active" defaultChecked={rule ? rule.active : true} className="h-4 w-4" /> Utilisée dans les devis
                      </label>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <label className="text-sm font-medium text-gray-700">
                        1. Où se termine le voyage ?
                        <input name="label" required maxLength={120} defaultValue={rule?.label || ''} placeholder="Ex. Tuléar" className={input} />
                      </label>
                      <label className="text-sm font-medium text-gray-700">
                        2. Combien de jours pour rentrer à Antananarivo ?
                        <input name="days" type="number" min={0} max={60} required defaultValue={rule?.days ?? ''} placeholder="Ex. 2" className={input} />
                      </label>
                      <label className="text-sm font-medium text-gray-700">
                        3. Combien de km par la route ?
                        <input name="returnDistanceKm" type="number" min={1} max={20000} step={1} defaultValue={rule?.returnDistanceKm ?? ''} placeholder="Ex. 940" className={input} />
                        <span className="mt-1 block text-xs font-normal text-gray-500">Sert au carburant du retour. Vide : le carburant du retour sera à préciser dans le devis.</span>
                      </label>
                    </div>

                    <fieldset>
                      <legend className="text-sm font-medium text-gray-700">4. Quels circuits se terminent là ?</legend>
                      <div className="mt-2 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                        {circuitOptions.map((c) => (
                          <label key={c.slug} className={`inline-flex items-center gap-2 rounded-md px-1.5 py-0.5 text-sm ${isComingSoon(c.slug) ? 'bg-violet-50 text-violet-900' : 'text-gray-700'}`}>
                            <input type="checkbox" name="circuitSlugs" value={c.slug} defaultChecked={ruleCircuits.includes(c.slug)} className="h-4 w-4" />
                            <span>{c.title}{isComingSoon(c.slug) && <span className="ml-1.5 rounded bg-violet-600 px-1 text-[0.6rem] font-semibold uppercase text-white">Bientôt</span>}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    <fieldset>
                      <legend className="text-sm font-medium text-gray-700">Voyage sur mesure : régions qui se terminent là <span className="font-normal text-gray-500">(facultatif)</span></legend>
                      <div className="mt-2 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
                        {regionGroups.map((g) => (
                          <label key={g.values.join(',')} className="inline-flex items-center gap-2 text-sm text-gray-700" title={g.values.join(', ')}>
                            <input type="checkbox" name="regionValues" value={g.values.join(',')} defaultChecked={g.values.some((v) => ruleRegions.includes(v))} className="h-4 w-4" />
                            <span>{g.label}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>

                    {/* Fermé par défaut : les champs restent envoyés à l'enregistrement, rien n'est perdu. */}
                    <details className="rounded-lg border border-gray-200 bg-gray-50/60">
                      <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium text-gray-700">Options avancées <span className="font-normal text-gray-500">{hasAdvanced ? '(réglages enregistrés, rarement à modifier)' : '(rarement utiles)'}</span></summary>
                      <div className="space-y-4 border-t border-gray-200 p-4">
                        <div className="grid gap-4 sm:grid-cols-2">
                          <label className="text-sm font-medium text-gray-700">
                            Si le véhicule rentre en bateau : nombre de jours
                            <input name="ferryDays" type="number" min={0} max={60} defaultValue={rule?.ferryDays ?? ''} placeholder="Vide = pas de bateau" className={input} />
                          </label>
                          <label className="text-sm font-medium text-gray-700">
                            Si le véhicule rentre en bateau : km par la route
                            <input name="ferryDistanceKm" type="number" min={1} max={20000} step={1} defaultValue={rule?.ferryDistanceKm ?? ''} placeholder="Sans compter la traversée" className={input} />
                          </label>
                        </div>
                        <label className="block text-sm font-medium text-gray-700">
                          Mots du titre ou de la destination qui déclenchent aussi cette règle (séparés par des virgules)
                          <input name="keywords" defaultValue={rule?.keywords || ''} placeholder="Ex. tulear, toliara" className={input} />
                        </label>
                        <div className="grid gap-4 sm:grid-cols-4">
                          <label className="text-sm font-medium text-gray-700 sm:col-span-3">
                            Autres codes reconnus (circuits, puis régions), séparés par des virgules
                            <input name="circuitSlugsExtra" defaultValue={extraCircuits.join(', ')} placeholder="Codes de circuits" className={input} />
                            <input name="regionValuesExtra" defaultValue={extraRegions.join(', ')} placeholder="Codes de régions" className={input} />
                          </label>
                          <label className="text-sm font-medium text-gray-700">
                            Position dans la liste
                            <input name="sortOrder" type="number" min={0} max={999} defaultValue={rule?.sortOrder ?? ''} className={input} />
                          </label>
                        </div>
                        <p className="text-xs text-gray-500">Si plusieurs règles correspondent à un devis, la plus longue s’applique.</p>
                      </div>
                    </details>

                    <div className="flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-4">
                      <button className={button}>{rule ? 'Enregistrer' : 'Ajouter'}</button>
                    </div>
                  </form>
                  {rule && (
                    <form action={deleteEmptyReturnRule} className="mt-2 text-right">
                      <input type="hidden" name="id" value={rule.id} />
                      <button className="text-xs font-medium text-red-700 hover:underline">Supprimer</button>
                    </form>
                  )}
                  </div>
                </details>
              )
            })}
            <p className="text-xs text-gray-500">
              Pensez à mettre à jour la FAQ (« Que sont les jours de retour à vide ? ») dans Sanity si vous modifiez ces règles.
            </p>
          </div>
        )}
      </section>
      )}
    </div>
  )
}
