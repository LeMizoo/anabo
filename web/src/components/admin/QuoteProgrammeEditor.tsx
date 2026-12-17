'use client'

import { useRef, useState, useTransition } from 'react'
import { ArrowDown, ArrowUp, Copy, Loader2, Plus, Trash2 } from 'lucide-react'
import { FormSubmitButton } from '@/components/admin/FormSubmitButton'
import { loadCircuitDaysAction, saveProgrammeAction } from '@/lib/quote-programme-actions'
import { PROGRAMME_LIMITS, type ProgrammeDay } from '@/lib/quote-programme-shared'

type Props = {
  quoteId: string
  /** Langue du client : les jours ajoutés viennent du circuit dans cette langue */
  lang: 'fr' | 'en' | 'it'
  circuits: { slug: string; title: string }[]
  defaultCircuit: string | null
  /** Premier jour du voyage (AAAA-MM-JJ) : chaque jour affiche sa date */
  startDate: string | null
  initial: { title: string | null; intro: string | null; days: ProgrammeDay[]; sharedWithClient: boolean } | null
}

type Row = ProgrammeDay & { key: number }

const LANG_LABEL = { fr: 'français', en: 'anglais', it: 'italien' } as const
const input = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'

export function QuoteProgrammeEditor({ quoteId, lang, circuits, defaultCircuit, startDate, initial }: Props) {
  const nextKey = useRef(0)
  const withKey = (d: ProgrammeDay): Row => ({ ...d, key: nextKey.current++ })
  const [days, setDays] = useState<Row[]>(() => (initial?.days || []).map(withKey))
  const [circuit, setCircuit] = useState(defaultCircuit && circuits.some((c) => c.slug === defaultCircuit) ? defaultCircuit : circuits[0]?.slug || '')
  const [message, setMessage] = useState<string | null>(null)
  const [loading, startLoading] = useTransition()

  const start = startDate ? new Date(`${startDate}T00:00:00Z`) : null
  const dateLabel = (i: number) =>
    start ? new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(start.getTime() + i * 86_400_000)) : null

  const update = (key: number, patch: Partial<ProgrammeDay>) => setDays((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const move = (index: number, delta: number) =>
    setDays((rows) => {
      const to = index + delta
      if (to < 0 || to >= rows.length) return rows
      const copy = [...rows]
      ;[copy[index], copy[to]] = [copy[to], copy[index]]
      return copy
    })
  const duplicate = (index: number) => setDays((rows) => [...rows.slice(0, index + 1), withKey(rows[index]), ...rows.slice(index + 1)])
  const remove = (key: number) => setDays((rows) => rows.filter((r) => r.key !== key))
  const addEmpty = () => setDays((rows) => (rows.length >= PROGRAMME_LIMITS.days ? rows : [...rows, withKey({ place: '', text: '', circuit: null })]))

  const addCircuitDays = () => {
    if (!circuit) return
    setMessage(null)
    startLoading(async () => {
      const found = await loadCircuitDaysAction(circuit, lang).catch(() => [])
      if (!found.length) {
        setMessage(`Ce circuit n’a pas de programme jour par jour en ${LANG_LABEL[lang]} dans Sanity.`)
        return
      }
      setDays((rows) => [...rows, ...found.map(withKey)].slice(0, PROGRAMME_LIMITS.days))
      setMessage(`${found.length} jour${found.length > 1 ? 's' : ''} ajouté${found.length > 1 ? 's' : ''} à la fin : retirez ou déplacez ceux qui ne conviennent pas.`)
    })
  }

  const json = JSON.stringify(days.map(({ place, text, circuit: c }) => ({ place, text, circuit: c ?? null })))

  return (
    <form action={saveProgrammeAction} className="space-y-4">
      <input type="hidden" name="quoteId" value={quoteId} />
      <input type="hidden" name="days" value={json} />

      <p className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-900">
        Le programme est écrit en <strong>{LANG_LABEL[lang]}</strong>, la langue du client : les jours ajoutés depuis un circuit
        arrivent dans cette langue. La numérotation et les dates se font toutes seules.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold text-gray-700">Titre du programme</span>
          <input name="title" defaultValue={initial?.title || ''} maxLength={PROGRAMME_LIMITS.title} placeholder="ex. Oiseaux et photo – 14 jours" className={`mt-1 ${input}`} />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-gray-700">Mot d’introduction (facultatif)</span>
          <textarea name="intro" defaultValue={initial?.intro || ''} maxLength={PROGRAMME_LIMITS.intro} rows={2} className={`mt-1 ${input}`} />
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
        <label className="min-w-[14rem] flex-1">
          <span className="text-xs font-semibold text-gray-700">{days.length ? 'Ajouter les jours d’un circuit' : 'Partir du programme d’un circuit'}</span>
          <select value={circuit} onChange={(e) => setCircuit(e.target.value)} className={`mt-1 ${input}`}>
            {circuits.map((c) => (
              <option key={c.slug} value={c.slug}>{c.title}</option>
            ))}
          </select>
        </label>
        <button type="button" onClick={addCircuitDays} disabled={loading || !circuit} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
          {days.length ? 'Ajouter ses jours' : 'Reprendre ses jours'}
        </button>
        {message && <p role="status" className="w-full text-xs text-gray-700">{message}</p>}
      </div>

      {days.length > 0 && (
        <ol className="space-y-3">
          {days.map((d, i) => (
            <li key={d.key} className="rounded-lg border border-gray-200 bg-white p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-900">Jour {i + 1}{dateLabel(i) ? ` · ${dateLabel(i)}` : ''}</span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter le jour ${i + 1}`} title="Monter" className="rounded border border-gray-300 p-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-30"><ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === days.length - 1} aria-label={`Descendre le jour ${i + 1}`} title="Descendre" className="rounded border border-gray-300 p-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-30"><ArrowDown className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  <button type="button" onClick={() => duplicate(i)} disabled={days.length >= PROGRAMME_LIMITS.days} aria-label={`Dupliquer le jour ${i + 1}`} title="Dupliquer (ex. 2 nuits au même endroit)" className="rounded border border-gray-300 p-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-30"><Copy className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  <button type="button" onClick={() => remove(d.key)} aria-label={`Retirer le jour ${i + 1}`} title="Retirer" className="rounded border border-red-200 p-1.5 text-red-700 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
                </span>
              </div>
              <input value={d.place} onChange={(e) => update(d.key, { place: e.target.value })} maxLength={PROGRAMME_LIMITS.place} placeholder="Lieux (ex. Antananarivo – Andasibe)" aria-label={`Lieux du jour ${i + 1}`} className={input} />
              <textarea value={d.text} onChange={(e) => update(d.key, { text: e.target.value })} maxLength={PROGRAMME_LIMITS.text} rows={3} placeholder="Ce qu’on fait ce jour-là" aria-label={`Texte du jour ${i + 1}`} className={`mt-2 ${input}`} />
            </li>
          ))}
        </ol>
      )}

      <button type="button" onClick={addEmpty} disabled={days.length >= PROGRAMME_LIMITS.days} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50">
        <Plus className="h-4 w-4" aria-hidden="true" />Ajouter un jour vide
      </button>

      <label className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900">
        <input type="checkbox" name="shared" defaultChecked={initial?.sharedWithClient ?? false} className="mt-0.5 h-4 w-4" />
        <span><strong>Visible par le client</strong> : dans « Mes documents » de sa page de suivi, et joint à l’e-mail du devis.</span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-gray-600">{days.length} jour{days.length > 1 ? 's' : ''}{days.length ? '' : ' : ajoutez au moins un jour'}</span>
        <FormSubmitButton label="Enregistrer le programme" pendingLabel="Enregistrement…" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink-soft disabled:opacity-60" />
      </div>
    </form>
  )
}
