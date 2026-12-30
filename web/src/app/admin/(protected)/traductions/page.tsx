import { redirect } from 'next/navigation'
import { Languages } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { formatMgDate, formatMgDateTime } from '@/lib/datetime'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { LANGUAGE_LABEL, TRANSLATION_WATCH_FROM, getTranslationOverview, type TranslationRowStatus } from '@/lib/translation-status'
import { closeTranslationNoteAction, dismissTranslationAction, prepareAlignmentAction, restoreTranslationAction } from '@/lib/translation-actions'
import { getLastRuns } from '@/lib/auto-align'

export const dynamic = 'force-dynamic'

const LANGS = ['fr', 'en', 'it'] as const
const btn = 'rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft disabled:opacity-60'
const btnLight = 'rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60'
const card = 'rounded-xl border border-gray-200 bg-white shadow-sm'

const STATUS: Record<TranslationRowStatus, { label: string; className: string }> = {
  todo: { label: 'À aligner', className: 'bg-sky-100 text-sky-900' },
  pending: { label: 'En cours', className: 'bg-amber-100 text-amber-900' },
  dismissed: { label: 'Rien à reporter', className: 'bg-gray-100 text-gray-700' },
  aligned: { label: 'Alignée', className: 'bg-green-100 text-green-900' },
  old: { label: 'Écart ancien', className: 'bg-gray-100 text-gray-500' },
}

const lang = (l: string) => LANGUAGE_LABEL[l] || l

/**
 * « Pages à aligner » (28/12/2026) : les pages Sanity modifiées dans une langue et pas encore dans les autres,
 * puis l'état de toutes les pages (date de publication de chaque langue, lien vers Studio).
 * Calcul : src/lib/translation-status.ts. Toute publication compte (texte, image, ordre ou masquage d'un bloc).
 */
export default async function TraductionsPage({ searchParams }: { searchParams: Promise<{ ok?: string; erreur?: string }> }) {
  const { ok, erreur } = await searchParams
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const overview = await getTranslationOverview()
  const todos = overview?.todos ?? []
  const rows = overview?.rows ?? []
  const notes = overview?.notes ?? []
  const pending = rows.filter((r) => r.status === 'pending')
  const runs = await getLastRuns(todos.map((t) => t.group))

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
          <Languages className="h-6 w-6 text-accent" aria-hidden="true" /> Pages à aligner
        </h1>
        <p className="mt-1 text-sm text-gray-500">Chaque page du site existe en Français, English et Italiano, dans Sanity Studio. Toute modification faite dans une langue (texte, image, bloc ajouté, déplacé ou masqué…) doit être refaite dans les deux autres.</p>
      </div>

      {ok && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">{ok}</p>}
      {erreur && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{erreur}</p>}
      {!overview && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">Sanity ne répond pas pour le moment. Réessayez dans un instant.</p>}

      <section id="tr-a-aligner" className={`${card} scroll-mt-20 border-sky-200`} aria-labelledby="tr-a-aligner-titre">
        <h2 id="tr-a-aligner-titre" className="border-b border-sky-100 bg-sky-50/60 px-5 py-3 text-lg font-semibold">À aligner ({todos.length})</h2>
        {todos.length === 0 ? (
          <p className="px-5 py-4 text-sm text-gray-500">Toutes les pages sont alignées.</p>
        ) : (
          <>
            <p className="px-5 pt-3 text-xs text-gray-600">Modifiées dans une langue depuis plus d’une heure (texte, image, bloc ajouté, déplacé ou masqué…), pas encore dans les autres. Ouvrez chaque version dans Studio, faites la même modification, puis Publish : la ligne disparaît d’elle-même. Si la modification ne concernait qu’une langue, cliquez sur « Rien à reporter ». « Préparer l’alignement automatique » reporte la dernière modification (photos, blocs ajoutés, retirés, déplacés ou masqués, réglages) dans un brouillon de chaque autre langue et liste les textes à traduire : relisez, traduisez, puis Publish.</p>
            <ul className="divide-y divide-gray-100">
              {todos.map((t) => (
                <li key={t.group} className="space-y-3 px-5 py-4 text-sm">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900">{t.title}{t.kind === 'legal' && <span className="ml-2 text-xs font-normal text-gray-500">page juridique</span>}</p>
                    <p className="text-gray-700">Modifiée : {t.updated.map((v) => `${lang(v.language)} (${formatMgDateTime(v.updatedAt)})`).join(', ')}</p>
                    <p className="text-xs text-sky-900">À mettre à jour : {t.behind.map((v) => lang(v.language)).join(', ')}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {t.updated.map((v) => (
                      <a key={v.id} href={v.studioUrl} target="_blank" rel="noopener noreferrer" className={btnLight}>{`Voir ${lang(v.language)} (modifiée)`}</a>
                    ))}
                    {t.behind.map((v) => (
                      <a key={v.id} href={v.studioUrl} target="_blank" rel="noopener noreferrer" className={btn}>{`Ouvrir ${lang(v.language)} dans Studio`}</a>
                    ))}
                    <form action={dismissTranslationAction}>
                      <input type="hidden" name="group" value={t.group} />
                      <input type="hidden" name="at" value={t.latestAt} />
                      <FormSubmitButton label="Rien à reporter" pendingLabel="…" className={btnLight} />
                    </form>
                    <form action={prepareAlignmentAction}>
                      <input type="hidden" name="group" value={t.group} />
                      <FormSubmitButton label="Préparer l’alignement automatique" pendingLabel="Préparation…" className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60" />
                    </form>
                  </div>
                  </div>
                  {(() => {
                    const run = runs[t.group]
                    if (!run || run.at < t.latestAt) return null
                    return (
                      <div className="rounded-lg border border-sky-100 bg-sky-50/50 px-3 py-2 text-xs text-gray-700">
                        <p className="font-semibold text-sky-900">{`Alignement préparé le ${formatMgDateTime(run.at)}, depuis ${lang(run.source)}`}</p>
                        {run.results.map((r) => (
                          <details key={r.language} className="mt-1">
                            <summary className="cursor-pointer">
                              {r.draftId
                                ? `${lang(r.language)} : brouillon prêt · ${r.applied.length} reporté(s) · ${r.translate.length} à traduire · ${r.manual.length} à faire à la main`
                                : `${lang(r.language)} : rien à reporter automatiquement · ${r.translate.length} à traduire · ${r.manual.length} à faire à la main`}
                              {r.studioUrl && <a href={r.studioUrl} target="_blank" rel="noopener noreferrer" className="ml-2 font-semibold text-sky-800 hover:underline">Ouvrir le brouillon dans Studio</a>}
                            </summary>
                            <ul className="mt-1 space-y-0.5 pl-4">
                              {r.applied.map((x, i) => <li key={`a${i}`}>✓ {x}</li>)}
                              {r.translate.map((x, i) => <li key={`t${i}`} className="text-sky-900">✎ À traduire : {x}</li>)}
                              {r.manual.map((x, i) => <li key={`m${i}`} className="text-amber-900">⚠ À faire à la main : {x}</li>)}
                            </ul>
                          </details>
                        ))}
                      </div>
                    )
                  })()}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {notes.length > 0 && (
        <section id="tr-a-verifier" className={`${card} scroll-mt-20 border-violet-200`} aria-labelledby="tr-a-verifier-titre">
          <h2 id="tr-a-verifier-titre" className="border-b border-violet-100 bg-violet-50/60 px-5 py-3 text-lg font-semibold">À vérifier ({notes.length})</h2>
          <p className="px-5 pt-3 text-xs text-gray-600">Différences repérées entre les langues (photos, descriptions, blocs masqués). Ouvrez la version concernée dans Studio, corrigez si besoin, puis Publish. Ensuite, cliquez sur « C’est corrigé ». Si la page passe dans « À aligner » après votre correction, cliquez sur « Rien à reporter ».</p>
          <ul className="divide-y divide-gray-100">
            {notes.map((n) => (
              <li key={n.key} className="space-y-3 px-5 py-4 text-sm">
                <p className="font-semibold text-gray-900">{n.title}</p>
                <ul className="list-disc space-y-1.5 pl-5 text-gray-700">
                  {n.points.map((p, i) => <li key={i} className="whitespace-pre-line break-words">{p}</li>)}
                </ul>
                <div className="flex flex-wrap items-center gap-2">
                  {n.versions.map((v) => (
                    <a key={v.id} href={v.studioUrl} target="_blank" rel="noopener noreferrer" className={btn}>{`Ouvrir ${lang(v.language)} dans Studio`}</a>
                  ))}
                  <form action={closeTranslationNoteAction}>
                    <input type="hidden" name="key" value={n.key} />
                    <FormSubmitButton label="C’est corrigé" pendingLabel="…" className={btnLight} />
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pending.length > 0 && (
        <section className={`${card} border-amber-200`} aria-labelledby="tr-en-cours">
          <h2 id="tr-en-cours" className="border-b border-amber-100 bg-amber-50/60 px-5 py-3 text-lg font-semibold">En cours ({pending.length})</h2>
          <p className="px-5 pt-3 text-xs text-gray-600">Modifiées il y a moins d’une heure : les autres langues sont peut-être en train d’être faites. Sans nouvelle publication, elles passeront dans « À aligner ».</p>
          <ul className="divide-y divide-gray-100">
            {pending.map((r) => (
              <li key={r.group} className="flex flex-col gap-3 px-5 py-4 text-sm lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900">{r.title}</p>
                  <p className="text-xs text-amber-900">Pas encore faites : {r.behind.map(lang).join(', ')}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {r.behind.map((l) => r.versions[l] && (
                    <a key={l} href={r.versions[l]!.studioUrl} target="_blank" rel="noopener noreferrer" className={btn}>{`Ouvrir ${lang(l)} dans Studio`}</a>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card} aria-labelledby="tr-toutes">
        <h2 id="tr-toutes" className="border-b border-gray-100 px-5 py-3 text-lg font-semibold">Toutes les pages ({rows.length})</h2>
        <p className="px-5 pt-3 text-xs text-gray-600">
          De la plus récemment modifiée à la plus ancienne. Chaque date est la dernière publication de la langue ; un clic l’ouvre dans Studio. En couleur : la langue à mettre à jour. « Rien à reporter » cliqué par erreur : « Remettre à aligner ».
          <span className="mt-1 block">{`« Écart ancien » : versions publiées à des dates différentes avant le début du suivi, le ${formatMgDate(TRANSLATION_WATCH_FROM)} (pas d’alerte).`}</span>
        </p>
        <div className="overflow-x-auto px-5 py-4">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase text-gray-500">
              <tr>
                <th scope="col" className="py-2 pr-3 font-semibold">Page</th>
                {LANGS.map((l) => <th key={l} scope="col" className="py-2 pr-3 font-semibold">{lang(l)}</th>)}
                <th scope="col" className="py-2 font-semibold">État</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <tr key={r.group} className="align-top">
                  <td className="py-2 pr-3">
                    <span className="font-medium text-gray-900">{r.title}</span>
                    {r.kind === 'legal' && <span className="ml-2 text-xs text-gray-500">page juridique</span>}
                  </td>
                  {LANGS.map((l) => {
                    const v = r.versions[l]
                    const late = r.behind.includes(l) && (r.status === 'todo' || r.status === 'pending')
                    return (
                      <td key={l} className="py-2 pr-3 whitespace-nowrap">
                        {v ? (
                          <a href={v.studioUrl} target="_blank" rel="noopener noreferrer" className={`hover:underline ${late ? 'font-semibold text-sky-800' : 'text-gray-700'}`}>{formatMgDateTime(v.updatedAt)}</a>
                        ) : (
                          <span className="text-red-700">absente</span>
                        )}
                      </td>
                    )
                  })}
                  <td className="py-2 whitespace-nowrap">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[r.status].className}`}>{STATUS[r.status].label}</span>
                    {r.status === 'dismissed' && (
                      <form action={restoreTranslationAction} className="mt-1">
                        <input type="hidden" name="group" value={r.group} />
                        <FormSubmitButton label="Remettre à aligner" pendingLabel="…" className="text-xs font-semibold text-sky-800 hover:underline disabled:opacity-60" />
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
