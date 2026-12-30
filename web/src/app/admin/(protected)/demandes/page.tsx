import { StickyTabs } from '@/components/admin/StickyTabs'
import { expireOutdatedQuotes } from '@/lib/quote-expiry'
import { OPEN_TARGETS } from '@/lib/admin-tasks'
import { getAdminLang } from '@/lib/admin-lang'
import { emailIssues } from '@/lib/email-check'
import { LinkSelect } from '@/components/admin/LinkSelect'
import { formatMgDateTime, formatTimestamp, formatTripDate } from '@/lib/datetime'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Archive, ArchiveRestore, ChevronDown, ChevronLeft, ChevronRight, FolderPlus } from 'lucide-react'
import { StatusSelect } from '@/components/admin/StatusSelect'
import { QuoteFilters } from '@/components/admin/QuoteFilters'
import { ClientAvatar } from '@/components/admin/ClientAvatar'
import { BulkSubmitButton, ConfirmSubmitButton, SelectAllCheckbox } from '@/components/admin/BulkSelection'
import { Prisma } from '@/generated/prisma/client'
import { QUOTE_STATUSES, isQuoteStatus } from '@/lib/quote-status'
import { CONTACT_SOURCES, CONTACT_SOURCE_LABELS, SERVICE_TYPES, SERVICE_TYPE_LABELS, contactSourceWhere, effectiveContactSource, effectiveServiceType, isContactSource, isServiceType, serviceTypeWhere } from '@/lib/commercial'
import { ARCHIVE_RULES, NOT_ARCHIVED, archiveRuleWhere } from '@/lib/quote-archive'
import { displayStatus, isReadyToArchive, isTripFinished } from '@/lib/trip-status'
import { archiveQuotes, markQuotesTest, unarchiveQuotes, unmarkQuotesTest } from '@/app/admin/actions'

export const dynamic = 'force-dynamic'

const ITEMS_PER_PAGE = 10
const FOLLOW_UP_DAYS = 7
const BULK_FORM_ID = 'bulk-archive-form'

type Props = {
  searchParams: Promise<{ ouvrir?: string; page?: string; q?: string; status?: string; sort?: string; suivi?: string; vue?: string; type?: string; source?: string }>
}

/** Numéros de pages à afficher : 1 … 4 5 6 … 12 */
function pageWindow(current: number, total: number): (number | '…')[] {
  const pages = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total))
  const sorted = [...pages].sort((a, b) => a - b)
  const out: (number | '…')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…')
    out.push(p)
  })
  return out
}

export default async function AdminDemandesPage({ searchParams }: Props) {
  const session = await auth()
  if (!session) redirect('/admin/login')

  const { page, q, status, sort, suivi, vue, type, source, ouvrir } = await searchParams
  // Guide global : « Y aller » sur une tâche de demande → la demande choisie s'ouvre au bon bloc de sa fiche
  const openTarget = ouvrir && OPEN_TARGETS[ouvrir] ? ouvrir : null
  const anchor = openTarget ? `#${openTarget}` : ''
  const lang = await getAdminLang()
  const typeFilter = isServiceType(type) ? type : null
  const sourceFilter = isContactSource(source) ? source : null
  // Onglet « Test » : demandes d'essai, conservées hors des listes de travail (se comporte comme les archives)
  const testView = vue === 'test'
  const archivesView = vue === 'archives' || testView
  const requestedPage = Math.max(1, Number(page) || 1)
  const search = (q || '').trim().slice(0, 100)
  const sortMode = sort === 'depart' ? 'depart' : 'recent'
  const followUp = !archivesView && suivi === 'relance'
  const depositView = !archivesView && suivi === 'acompte'
  // Demandes avec des documents envoyés par le client, pas encore consultés (cloche de l'Admin)
  const documentsView = !archivesView && suivi === 'documents'
  // Voyages terminés (statut « Terminé » calculé) : confirmés dont la date de retour est passée
  const finishedView = !archivesView && suivi === 'termines'
  const finishedCandidates = await prisma.quoteRequest.findMany({
    where: { ...NOT_ARCHIVED, status: 'CONFIRME', OR: [{ startDate: { lt: new Date() } }, { acceptedStartDate: { lt: new Date() } }] },
    select: { id: true, status: true, startDate: true, endDate: true, acceptedStartDate: true, acceptedEndDate: true, selectedDurationDays: true, quoteTotalAmount: true, balancePaidAt: true, assignedDriverId: true, driverAmount: true, driverPaidAt: true, archivedAt: true },
  })
  const finishedQuotes = finishedCandidates.filter((q) => isTripFinished(q))
  const finishedIds = finishedQuotes.map((q) => q.id)
  const readyToArchiveCount = finishedQuotes.filter((q) => isReadyToArchive(q)).length
  const documentQuoteIds = documentsView
    ? await prisma.quoteDocument.findMany({ where: { source: 'CLIENT', seenAt: null, deletedAt: null }, select: { quoteId: true }, distinct: ['quoteId'] }).then((rows) => rows.map((r) => r.quoteId)).catch(() => [])
    : []
  const followUpLimit = new Date(Date.now() - FOLLOW_UP_DAYS * 86_400_000)

  const searchWhere: Prisma.QuoteRequestWhereInput = search
    ? {
        OR: [
          { reference: { contains: search } },
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { email: { contains: search } },
          { phone: { contains: search } },
          { circuitTitle: { contains: search } },
        ],
      }
    : {}
  const scopeWhere: Prisma.QuoteRequestWhereInput = testView ? { testAt: { not: null } } : archivesView ? { archivedAt: { not: null } } : NOT_ARCHIVED
  // Filtres prestation / origine (phase 3)
  const commercialWhere: Prisma.QuoteRequestWhereInput = {
    AND: [
      ...(typeFilter ? [serviceTypeWhere(typeFilter) as Prisma.QuoteRequestWhereInput] : []),
      ...(sourceFilter ? [contactSourceWhere(sourceFilter) as Prisma.QuoteRequestWhereInput] : []),
    ],
  }
  const baseWhere: Prisma.QuoteRequestWhereInput = { ...searchWhere, ...scopeWhere, ...commercialWhere }

  const followUpWhere: Prisma.QuoteRequestWhereInput = { status: 'DEVIS_ENVOYE', quoteSentAt: { lt: followUpLimit } }
  const depositWhere: Prisma.QuoteRequestWhereInput = { status: 'CONFIRME', depositPaidAt: null, id: { notIn: finishedIds } }

  const whereClause: Prisma.QuoteRequestWhereInput = {
    ...baseWhere,
    ...(followUp ? followUpWhere : depositView ? depositWhere : documentsView ? { id: { in: documentQuoteIds } } : finishedView ? { id: { in: finishedIds } } : status === 'CONFIRME' && !archivesView ? { status, id: { notIn: finishedIds } } : isQuoteStatus(status) ? { status } : {}),
  }

  const orderBy: Prisma.QuoteRequestOrderByWithRelationInput[] = testView
    ? [{ createdAt: 'desc' }]
    : archivesView
    ? [{ archivedAt: 'desc' }]
    : sortMode === 'depart'
      ? [{ startDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }]
      : [{ createdAt: 'desc' }]

  await expireOutdatedQuotes()
  const [totalQuotes, statusGroups, totalAll, followUpCount, depositCount, archivedCount, ruleCounts, testCount] = await Promise.all([
    prisma.quoteRequest.count({ where: whereClause }),
    prisma.quoteRequest.groupBy({ by: ['status'], where: baseWhere, _count: { status: true } }),
    prisma.quoteRequest.count({ where: baseWhere }),
    prisma.quoteRequest.count({ where: { ...searchWhere, ...NOT_ARCHIVED, ...followUpWhere } }),
    prisma.quoteRequest.count({ where: { ...searchWhere, ...NOT_ARCHIVED, ...depositWhere } }),
    prisma.quoteRequest.count({ where: { ...searchWhere, archivedAt: { not: null } } }),
    Promise.all(ARCHIVE_RULES.map((rule) => prisma.quoteRequest.count({ where: archiveRuleWhere(rule.value) }))),
    prisma.quoteRequest.count({ where: { ...searchWhere, testAt: { not: null } } }),
  ])

  const totalPages = Math.max(1, Math.ceil(totalQuotes / ITEMS_PER_PAGE))
  const currentPage = Math.min(requestedPage, totalPages)
  const quotes = await prisma.quoteRequest.findMany({
    where: whereClause,
    orderBy,
    skip: (currentPage - 1) * ITEMS_PER_PAGE,
    take: ITEMS_PER_PAGE,
  })

  const countFor = (value: string) => statusGroups.find((group) => group.status === value)?._count.status || 0

  const buildUrl = (changes: Record<string, string | null>) => {
    const params = new URLSearchParams()
    const current: Record<string, string | undefined> = {
      vue: testView ? 'test' : archivesView ? 'archives' : undefined,
      q: search || undefined,
      status: isQuoteStatus(status) ? status : undefined,
      sort: sortMode === 'depart' ? 'depart' : undefined,
      suivi: followUp ? 'relance' : depositView ? 'acompte' : documentsView ? 'documents' : finishedView ? 'termines' : undefined,
      page: currentPage > 1 ? String(currentPage) : undefined,
      type: typeFilter || undefined,
      source: sourceFilter || undefined,
    }
    for (const [key, value] of Object.entries({ ...current, ...changes })) {
      if (value && !(key === 'page' && value === '1')) params.set(key, value)
    }
    const query = params.toString()
    return `/admin/demandes${query ? `?${query}` : ''}`
  }
  const returnTo = buildUrl({})

  const tabs = [
    {
      label: 'Toutes',
      count: archivesView ? null : totalAll,
      href: buildUrl({ vue: null, status: null, suivi: null, page: null }),
      active: !archivesView && !followUp && !depositView && !finishedView && !documentsView && !isQuoteStatus(status),
    },
    ...QUOTE_STATUSES.map((item) => ({
      label: item.label,
      // « Confirmé » : voyages à venir ou en cours ; les voyages passés sont comptés dans « Terminé »
      count: archivesView ? null : Math.max(0, countFor(item.value) - (item.value === 'CONFIRME' ? finishedIds.length : 0)),
      href: buildUrl({ vue: null, status: item.value, suivi: null, page: null }),
      active: !archivesView && !followUp && !depositView && !finishedView && status === item.value,
    })).flatMap((tab) => tab.label === 'Confirmé'
      // « Terminé » (calculé) juste après « Confirmé » : voyages confirmés dont le retour est passé
      ? [tab, { label: readyToArchiveCount ? `Terminé · ${readyToArchiveCount} à archiver` : 'Terminé', count: finishedIds.length, href: buildUrl({ vue: null, status: null, suivi: 'termines', page: null }), active: finishedView }]
      : [tab]),
    { group: 'action', label: `À relancer (+${FOLLOW_UP_DAYS} j)`, count: followUpCount, href: buildUrl({ vue: null, status: null, suivi: 'relance', page: null }), active: followUp },
    { group: 'action', label: 'Acompte en attente', count: depositCount, href: buildUrl({ vue: null, status: null, suivi: 'acompte', page: null }), active: depositView },
    { group: 'rangement', label: 'Archivées', count: archivedCount, href: buildUrl({ vue: 'archives', status: null, suivi: null, page: null }), active: archivesView && !testView, archive: true },
    ...(testCount ? [{ group: 'rangement', label: 'Test', count: testCount, href: buildUrl({ vue: 'test', status: null, suivi: null, page: null }), active: testView, archive: true }] : []),
  ]

  const stepTabs = tabs.filter((tab) => !('group' in tab))
  // Rien à relancer ni acompte attendu : la ligne « À faire » n'est pas affichée
  const actionTabs = tabs.filter((tab) => 'group' in tab && tab.group === 'action' && (tab.active || !!tab.count))
  const storageTabs = tabs.filter((tab) => 'group' in tab && tab.group === 'rangement')

  const exportParams = new URLSearchParams({
    ...(search ? { q: search } : {}),
    ...(isQuoteStatus(status) && !followUp ? { status } : {}),
    ...(testView ? { test: '1' } : archivesView ? { archives: '1' } : {}),
  }).toString()

  const firstItem = totalQuotes === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1
  const lastItem = Math.min(currentPage * ITEMS_PER_PAGE, totalQuotes)

  // Adresses e-mail refusées par la messagerie du client (webhook Resend), pas encore corrigées
  const badEmails = await emailIssues(quotes.map((q) => q.id))

  const badges = (quote: (typeof quotes)[number]) => {
    const out: { label: string; cls: string }[] = []
    if (quote.testAt) return [{ label: 'Test', cls: 'bg-purple-100 text-purple-800' }]
    if (badEmails.has(quote.id)) out.push({ label: 'E-mail invalide', cls: 'bg-red-600 text-white' })
    out.push({ label: SERVICE_TYPE_LABELS[effectiveServiceType(quote)].fr, cls: 'bg-slate-100 text-slate-700' })
    const origin = effectiveContactSource(quote)
    if (origin !== 'SITE') out.push({ label: CONTACT_SOURCE_LABELS[origin], cls: 'bg-violet-100 text-violet-800' })
    if (quote.status === 'DEVIS_ENVOYE' && quote.quoteSentAt && quote.quoteSentAt < followUpLimit)
      out.push({ label: 'À relancer', cls: 'bg-orange-100 text-orange-800' })
    if (quote.status === 'CONFIRME' && !quote.depositPaidAt && !isTripFinished(quote)) out.push({ label: 'Acompte en attente', cls: 'bg-blue-100 text-blue-800' })
    if (quote.status === 'CONFIRME' && quote.depositPaidAt && !isTripFinished(quote)) out.push({ label: 'Acompte reçu', cls: 'bg-green-100 text-green-800' })
    if (isTripFinished(quote)) out.push({ label: 'Terminé', cls: 'bg-slate-700 text-white' })
    if (isReadyToArchive(quote)) out.push({ label: 'À archiver', cls: 'bg-amber-100 text-amber-900' })
    if (!quote.archivedAt && quote.status === 'NOUVEAU' && Date.now() - quote.createdAt.getTime() > 86_400_000)
      out.push({ label: '+24 h', cls: 'bg-red-100 text-red-800' })
    return out
  }

  const rowAction = (quote: (typeof quotes)[number]) =>
    quote.testAt ? (
      <form action={unmarkQuotesTest}>
        <input type="hidden" name="ids" value={quote.id} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <button type="submit" title="Retirer des tests : la demande redevient une vraie demande" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100">
          <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
          <span>Retirer des tests</span>
        </button>
      </form>
    ) : quote.archivedAt ? (
      <form action={unarchiveQuotes}>
        <input type="hidden" name="ids" value={quote.id} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <button type="submit" title="Désarchiver" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100">
          <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
          <span>Désarchiver</span>
        </button>
      </form>
    ) : (
      <form action={archiveQuotes}>
        <input type="hidden" name="ids" value={quote.id} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <button type="submit" title="Archiver" className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-100">
          <Archive className="h-4 w-4" aria-hidden="true" />
          <span>Archiver</span>
        </button>
      </form>
    )

  const checkbox = (quote: (typeof quotes)[number]) => (
    <input
      type="checkbox"
      name="ids"
      value={quote.id}
      form={BULK_FORM_ID}
      data-bulk
      aria-label={`Sélectionner ${quote.reference}`}
      className="h-4 w-4 rounded border-gray-300 text-blue-700"
    />
  )

  return (
    <div className="mx-auto max-w-7xl">
      {openTarget && (
        <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-accent/40 bg-accent/10 px-4 py-3 text-sm text-ink">
          <span>
            {lang === 'en' ? <>Pick the request: it opens directly at <strong>{OPEN_TARGETS[openTarget][1]}</strong>.</> : <>Choisissez la demande : elle s’ouvrira directement sur <strong>{OPEN_TARGETS[openTarget][0]}</strong>.</>}
          </span>
          <Link href="/admin/guide" className="text-xs font-semibold text-blue-700 hover:underline">{lang === 'en' ? '← Back to the guide' : '← Retour au guide'}</Link>
        </div>
      )}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{testView ? 'Demandes de test' : archivesView ? 'Demandes archivées' : 'Demandes de devis'}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Connecté en tant que <strong>{session.user?.name}</strong> ({session.user?.email})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/demandes/nouvelle"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
        >
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          Nouveau dossier
        </Link>
        <details className="group relative">
          <summary className="inline-flex cursor-pointer list-none items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50">
            Plus <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="absolute left-0 z-20 mt-1 w-60 rounded-xl border border-gray-200 bg-white p-1.5 text-sm shadow-lg sm:left-auto sm:right-0">
            <Link href="/admin/demandes/verifier-emails" title="Contrôle les adresses des clients sans envoyer aucun message" className="block rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-50">
              Vérifier les e-mails
            </Link>
            <a href={`/admin/demandes/export${exportParams ? `?${exportParams}` : ''}`} className="block rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-50">
              Exporter en CSV ({totalQuotes})
            </a>
          </div>
        </details>
        </div>
      </div>

      {/* Téléphone : liste déroulante, figée en haut */}
      <div className="sticky top-24 z-30 -mx-4 mb-3 border-b border-gray-200 bg-cream-light/95 px-4 pb-2 pt-1 backdrop-blur short:top-14 sm:hidden">
      <LinkSelect
        label="Afficher"
        options={tabs.map((tab) => ({ label: `${tab.group === 'action' ? 'À faire · ' : tab.group === 'rangement' ? 'Rangement · ' : ''}${tab.label}${tab.count !== null ? ` (${tab.count})` : ''}`, href: tab.href, active: tab.active }))}
      />
      </div>
      {/* Onglets en trois groupes : étapes du dossier (figées en haut), actions à faire, rangement (archives et tests) */}
        <StickyTabs label="Étapes des demandes" activeKey={stepTabs.find((tab) => tab.active)?.label || ''} className="mb-2 hidden sm:block">
          <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-500">Étapes</span>
          {stepTabs.map((tab) => (
            <Link
              key={tab.label}
              href={tab.href}
              aria-current={tab.active ? 'page' : undefined}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium transition ${tab.active ? 'border-ink bg-ink text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
            >
              {tab.label}
              {tab.count !== null && <span className={tab.active ? 'text-blue-100' : 'text-gray-500'}>({tab.count})</span>}
            </Link>
          ))}
        </StickyTabs>
      <div className="mb-4 hidden sm:block">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {actionTabs.length > 0 && <nav aria-label="Actions à faire" className="flex flex-wrap items-center gap-2">
            <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wide text-gray-500">À faire</span>
            {actionTabs.map((tab) => (
              <Link
                key={tab.label}
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium transition ${
                  tab.active
                    ? 'border-ink bg-ink text-white'
                    : tab.count
                      ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      : 'border-gray-200 bg-white text-gray-400 hover:bg-gray-50'
                }`}
              >
                {tab.label}
                {tab.count !== null && <span className={tab.active ? 'text-blue-100' : ''}>({tab.count})</span>}
              </Link>
            ))}
          </nav>}
          <nav aria-label="Rangement" className="flex flex-wrap items-center gap-3 text-sm">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">Rangement</span>
            {storageTabs.map((tab) => (
              <Link
                key={tab.label}
                href={tab.href}
                aria-current={tab.active ? 'page' : undefined}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 ${tab.active ? 'bg-ink font-semibold text-white' : 'text-gray-600 underline-offset-2 hover:bg-gray-100 hover:underline'}`}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
                {tab.count !== null && <span className={tab.active ? 'text-blue-100' : 'text-gray-400'}>({tab.count})</span>}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex-1">
          <QuoteFilters />
          {/* Filtres rares : repliés, ouverts quand l'un d'eux est utilisé */}
          <details open={!!(typeFilter || sourceFilter)} className="-mt-3 mb-2">
          <summary className="cursor-pointer py-1 text-sm font-medium text-gray-600 hover:text-gray-900">Filtrer par prestation ou origine</summary>
          <form method="get" className="mt-2 grid grid-cols-2 items-end gap-2 rounded-xl border border-gray-200 bg-white p-3 text-sm shadow-sm sm:flex sm:flex-wrap sm:gap-3">
            {archivesView && <input type="hidden" name="vue" value={testView ? 'test' : 'archives'} />}
            {search && <input type="hidden" name="q" value={search} />}
            {isQuoteStatus(status) && <input type="hidden" name="status" value={status} />}
            <label className="text-xs text-gray-600 sm:text-sm">Prestation
              <select name="type" defaultValue={typeFilter || ''} className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 sm:ml-2 sm:mt-0 sm:inline-block sm:w-auto">
                <option value="">Toutes</option>
                {SERVICE_TYPES.map((value) => <option key={value} value={value}>{SERVICE_TYPE_LABELS[value].fr}</option>)}
              </select>
            </label>
            <label className="text-xs text-gray-600 sm:text-sm">Origine
              <select name="source" defaultValue={sourceFilter || ''} className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 sm:ml-2 sm:mt-0 sm:inline-block sm:w-auto">
                <option value="">Toutes</option>
                {CONTACT_SOURCES.map((value) => <option key={value} value={value}>{CONTACT_SOURCE_LABELS[value]}</option>)}
              </select>
            </label>
            <button type="submit" className="col-span-2 rounded-lg bg-ink px-3 py-2 font-semibold text-white hover:bg-ink-soft sm:col-span-1 sm:py-1.5">Filtrer</button>
            {(typeFilter || sourceFilter) && <a href={buildUrl({ type: null, source: null, page: null })} className="text-gray-500 underline">Effacer</a>}
          </form>
          </details>
        </div>
        {!archivesView && (
          <>
          <LinkSelect
            label="Trier"
            className="sm:hidden"
            options={[
              { label: 'Plus récentes', href: buildUrl({ sort: null, page: null }), active: sortMode === 'recent' },
              { label: 'Départ le plus proche', href: buildUrl({ sort: 'depart', page: null }), active: sortMode === 'depart' },
            ]}
          />
          <div className="hidden flex-wrap items-center gap-2 text-sm sm:flex">
            <span className="text-gray-500">Trier :</span>
            <Link
              href={buildUrl({ sort: null, page: null })}
              className={`rounded-lg px-3 py-1.5 font-medium ${sortMode === 'recent' ? 'bg-gray-900 text-white' : 'border border-gray-300 bg-white text-gray-700'}`}
            >
              Plus récentes
            </Link>
            <Link
              href={buildUrl({ sort: 'depart', page: null })}
              className={`rounded-lg px-3 py-1.5 font-medium ${sortMode === 'depart' ? 'bg-gray-900 text-white' : 'border border-gray-300 bg-white text-gray-700'}`}
            >
              Départ le plus proche
            </Link>
          </div>
          </>
        )}
      </div>

      {!archivesView && ruleCounts.some((count) => count > 0) && (
        <details className="group mb-4 rounded-xl border border-gray-200 bg-white shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-gray-800">
            <span className="inline-flex items-center gap-2">
              <Archive className="h-4 w-4 text-gray-500" aria-hidden="true" />
              Archivage rapide
              <span className="font-normal text-gray-500">
                ({ruleCounts.reduce((a, b) => a + b, 0)} demande(s) archivable(s))
              </span>
            </span>
            <ChevronRight className="h-4 w-4 text-gray-500 transition group-open:rotate-90" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 border-t border-gray-100 p-4 lg:grid-cols-3">
            {ARCHIVE_RULES.map((rule, i) => (
              <form key={rule.value} action={archiveQuotes} className="flex flex-col justify-between gap-3 rounded-lg bg-gray-50 p-3">
                <div>
                  <p className="text-sm font-semibold text-gray-900">
                    {rule.label} <span className="font-normal text-gray-500">({ruleCounts[i]})</span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-gray-600">{rule.help}</p>
                </div>
                <input type="hidden" name="rule" value={rule.value} />
                <input type="hidden" name="returnTo" value={buildUrl({ page: null })} />
                <ConfirmSubmitButton
                  label={`Archiver ${ruleCounts[i]} demande(s)`}
                  confirmMessage={`Archiver ${ruleCounts[i]} demande(s) : « ${rule.label} » ? Elles resteront consultables dans l’onglet Archivées.`}
                  disabled={ruleCounts[i] === 0}
                />
              </form>
            ))}
          </div>
        </details>
      )}

      {/* Formulaire des actions groupées : les cases à cocher y sont rattachées par l’attribut form. */}
      <form
        id={BULK_FORM_ID}
        action={testView ? unmarkQuotesTest : archivesView ? unarchiveQuotes : archiveQuotes}
        className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <input type="hidden" name="returnTo" value={returnTo} />
        <label className="inline-flex items-center gap-2 text-gray-600 md:hidden">
          <SelectAllCheckbox /> Tout sélectionner
        </label>
        <p className="text-gray-600">
          {totalQuotes === 0 ? 'Aucun résultat' : `${firstItem}–${lastItem} sur ${totalQuotes} demande(s)`}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!archivesView && (
            <BulkSubmitButton
              formId={BULK_FORM_ID}
              formAction={markQuotesTest}
              variant="outline"
              label="Classer en test la sélection"
              confirmMessage="Classer {n} demande(s) en test ? Elles seront retirées des listes, du tableau de bord, de la comptabilité et des relances (réversible dans Rangement > Test)."
            />
          )}
          <BulkSubmitButton formId={BULK_FORM_ID} label={testView ? 'Retirer des tests' : archivesView ? 'Désarchiver la sélection' : 'Archiver la sélection'} />
        </div>
      </form>

      {/* Ordinateur : tableau compact, sans défilement horizontal à partir de 1024 px */}
      <div className="hidden overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm md:block">
        <div className="w-full overflow-x-auto">
          <table className="w-full table-fixed text-left text-sm text-gray-600">
            <colgroup>
              <col className="w-10" />
              <col className="w-[24%]" />
              <col className="w-[22%]" />
              <col />
              <col className="w-40" />
              <col className="w-28" />
            </colgroup>
            <thead className="bg-gray-50 text-xs uppercase text-gray-700">
              <tr>
                <th className="px-3 py-3">
                  <SelectAllCheckbox />
                </th>
                <th className="px-3 py-3" title="Heure de Madagascar (GMT+3)">Demande · reçue (GMT+3)</th>
                <th className="px-3 py-3">Client</th>
                <th className="px-3 py-3">Voyage</th>
                <th className="px-3 py-3">Statut</th>
                <th className="px-3 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {quotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                    {testView ? 'Aucune demande de test.' : archivesView ? 'Aucune demande archivée.' : 'Aucune demande ne correspond à ces critères.'}
                  </td>
                </tr>
              ) : (
                quotes.map((quote) => (
                  <tr key={quote.id} className="align-top hover:bg-gray-50">
                    <td className="px-3 py-3">{checkbox(quote)}</td>
                    <td className="px-3 py-3">
                      <Link href={`/admin/demandes/${quote.id}${anchor}`} className="block truncate font-semibold text-gray-900 hover:text-blue-700 hover:underline" title={quote.reference}>
                        {quote.reference}
                      </Link>
                      <span className="block text-xs text-gray-500" title={formatTimestamp(quote.createdAt, 'fr')}>
                        {formatMgDateTime(quote.createdAt, 'fr')}
                      </span>
                      {quote.archivedAt && (
                        <span className="block text-xs text-gray-500" title={quote.archivedBy || ''}>
                          Archivée le {formatMgDateTime(quote.archivedAt, 'fr')}
                        </span>
                      )}
                      {badges(quote).length > 0 && (
                        <span className="mt-1 flex flex-wrap gap-1">
                          {badges(quote).map((b) => (
                            <span key={b.label} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.cls}`}>
                              {b.label}
                            </span>
                          ))}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ClientAvatar name={`${quote.firstName} ${quote.lastName}`} status={quote.testAt ? undefined : quote.status} />
                        <div className="min-w-0">
                          <span className="block truncate font-medium text-gray-900">
                            {quote.firstName} {quote.lastName}
                          </span>
                          <span className="block truncate text-xs text-gray-500" title={quote.email}>
                            {quote.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="block truncate text-gray-800" title={quote.circuitTitle || quote.circuitSlug || ''}>
                        {quote.circuitTitle || quote.circuitSlug || '—'}
                      </span>
                      <span className="block text-xs text-gray-500">
                        Départ {formatTripDate(quote.startDate)}
                        {quote.selectedDurationDays ? ` · ${quote.selectedDurationDays} j` : ''} · {quote.adults} ad.
                        {quote.children ? ` / ${quote.children} enf.` : ''}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {quote.archivedAt ? (
                        <span className="text-sm text-gray-700">{displayStatus(quote).label}</span>
                      ) : (
                        <StatusSelect quoteId={quote.id} currentStatus={quote.status} finished={isTripFinished(quote)} />
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-end gap-1">
                        <Link href={`/admin/demandes/${quote.id}${anchor}`} className="rounded-md px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                          Ouvrir
                        </Link>
                        {rowAction(quote)}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile : cartes */}
      <ul className="space-y-3 md:hidden">
        {quotes.length === 0 && (
          <li className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
            {testView ? 'Aucune demande de test.' : archivesView ? 'Aucune demande archivée.' : 'Aucune demande ne correspond à ces critères.'}
          </li>
        )}
        {quotes.map((quote) => (
          <li key={quote.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="pt-0.5">{checkbox(quote)}</div>
              <div className="min-w-0 flex-1">
                <Link href={`/admin/demandes/${quote.id}${anchor}`} className="block truncate font-semibold text-gray-900">
                  {quote.reference}
                </Link>
                <p className="text-xs text-gray-500">{formatMgDateTime(quote.createdAt, 'fr')} (GMT+3)</p>
                <p className="mt-2 flex min-w-0 items-center gap-2 text-sm font-medium text-gray-900">
                  <ClientAvatar size="sm" name={`${quote.firstName} ${quote.lastName}`} status={quote.testAt ? undefined : quote.status} />
                  <span className="truncate">{quote.firstName} {quote.lastName}</span>
                </p>
                <p className="truncate text-xs text-gray-500">{quote.email}</p>
                <p className="mt-1 truncate text-sm text-gray-700">{quote.circuitTitle || quote.circuitSlug || '—'}</p>
                <p className="text-xs text-gray-500">
                  Départ {formatTripDate(quote.startDate)} · {quote.adults} ad.{quote.children ? ` / ${quote.children} enf.` : ''}
                </p>
                {badges(quote).length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {badges(quote).map((b) => (
                      <span key={b.label} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${b.cls}`}>
                        {b.label}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  {quote.archivedAt ? (
                    <span className="text-sm text-gray-700">{displayStatus(quote).label}</span>
                  ) : (
                    <StatusSelect quoteId={quote.id} currentStatus={quote.status} finished={isTripFinished(quote)} />
                  )}
                  <div className="flex items-center gap-1">
                    <Link href={`/admin/demandes/${quote.id}${anchor}`} className="rounded-md px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                      Ouvrir
                    </Link>
                    {rowAction(quote)}
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <p className="text-sm text-gray-600">
            Page <span className="font-medium">{currentPage}</span> sur <span className="font-medium">{totalPages}</span>
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <Link
              href={buildUrl({ page: String(currentPage - 1) })}
              aria-disabled={currentPage <= 1}
              aria-label="Page précédente"
              className={`inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-medium ${
                currentPage <= 1 ? 'pointer-events-none bg-gray-100 text-gray-500' : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Précédent</span>
            </Link>
            {pageWindow(currentPage, totalPages).map((p, i) =>
              p === '…' ? (
                <span key={`gap-${i}`} className="px-1 text-gray-500">…</span>
              ) : (
                <Link
                  key={p}
                  href={buildUrl({ page: String(p) })}
                  aria-current={p === currentPage ? 'page' : undefined}
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium ${
                    p === currentPage ? 'border-ink bg-ink text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {p}
                </Link>
              ),
            )}
            <Link
              href={buildUrl({ page: String(currentPage + 1) })}
              aria-disabled={currentPage >= totalPages}
              aria-label="Page suivante"
              className={`inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 text-sm font-medium ${
                currentPage >= totalPages ? 'pointer-events-none bg-gray-100 text-gray-500' : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span className="hidden sm:inline">Suivant</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      )}
    </div>
  )
}
