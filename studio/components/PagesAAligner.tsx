import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, Box, Button, Card, Flex, Heading, Spinner, Stack, Text } from '@sanity/ui'
import { RefreshIcon, TranslateIcon } from '@sanity/icons'
import { useClient } from 'sanity'
import { IntentLink } from 'sanity/router'

/**
 * « Pages à aligner » dans Studio (28/12/2026) : même vue que la page de l'Admin (/admin/traductions).
 * Une page existe en un document par langue ; si une langue est publiée (texte, image, bloc ajouté, déplacé ou
 * masqué…) et que les autres ne le sont pas dans l'heure, la page est « à aligner ».
 * Même calcul que web/src/lib/translation-status.ts : garder les deux en accord.
 * « Rien à reporter » / « Remettre à aligner » écrivent dans le document `translationChecks` (partagé avec l'Admin).
 */

const API = { apiVersion: '2024-10-06' }
const CHECK_ID = 'translationChecks'
const GRACE_MS = 60 * 60 * 1000
const WATCH_FROM = '2026-12-21T00:00:00Z'
const ORDER = ['fr', 'en', 'it'] as const
const LANG: Record<string, string> = { fr: 'Français', en: 'English', it: 'Italiano' }

const QUERY = `{
  "docs": *[_type in ["page", "legalPage"] && !(_id in path("drafts.**")) && defined(language)]{
    _id, _type, _updatedAt, language, title,
    "group": select(_type == "page" => "page:" + coalesce(translationGroup, slug.current), "legal:" + key)
  },
  "acks": *[_id == $ackId][0].acks,
  "notes": *[_id == $ackId][0].notes
}`

type Doc = { _id: string; _type: string; _updatedAt: string; language: string; title?: string; group?: string }
type Ack = { _key?: string; group?: string; at?: string }
/** Point « À vérifier » : écart repéré par l'équipe, que les dates de publication ne montrent pas (même liste que l'Admin). */
type Note = { _key: string; group?: string; points?: string[]; at?: string; doneAt?: string }
type Status = 'todo' | 'pending' | 'dismissed' | 'aligned' | 'old'
type Row = { group: string; title: string; legal: boolean; latestAt: string; versions: Partial<Record<string, Doc>>; changed: string[]; behind: string[]; status: Status }

const PREV_CACHE = new Map<string, string | null>()

const STATUS: Record<Status, { label: string; tone: 'primary' | 'caution' | 'default' | 'positive' }> = {
  todo: { label: 'À aligner', tone: 'primary' },
  pending: { label: 'En cours', tone: 'caution' },
  dismissed: { label: 'Rien à reporter', tone: 'default' },
  aligned: { label: 'Alignée', tone: 'positive' },
  old: { label: 'Écart ancien', tone: 'default' },
}

const dateFr = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Indian/Antananarivo' }) : '—'

type Prev = Record<string, string | null | undefined>

/**
 * Référence d'une page : sa dernière VRAIE modification. Une publication qui rattrape une autre langue (juste avant,
 * cette version était en retard) n'en est pas une. Même règle que referenceOf dans web/src/lib/translation-status.ts.
 */
function referenceOf(list: Doc[], prev: Prev): Doc {
  const t = (d: Doc) => Date.parse(d._updatedAt)
  const genuine = list.filter((d) => {
    const p = prev[d._id]
    if (!p) return true
    const pm = Date.parse(p)
    return !list.some((o) => o !== d && t(o) > pm + GRACE_MS && t(o) <= t(d))
  })
  return (genuine.length ? genuine : list).reduce((a, b) => (t(a) >= t(b) ? a : b))
}

export function computeRows(docs: Doc[], acks: Ack[], now: number, prev: Prev = {}): Row[] {
  const ackAt = new Map(acks.filter((a) => a.group && a.at).map((a) => [a.group as string, a.at as string]))
  const groups = new Map<string, Doc[]>()
  for (const d of docs) if (d.group && d.language) groups.set(d.group, [...(groups.get(d.group) || []), d])
  const rows: Row[] = []
  for (const [group, list] of groups) {
    const latest = referenceOf(list, prev)
    const latestMs = Date.parse(latest._updatedAt)
    const versions: Row['versions'] = {}
    for (const d of list) versions[d.language] = d
    const langs = ORDER.filter((l) => versions[l])
    const behind = langs.filter((l) => latestMs - Date.parse(versions[l]!._updatedAt) > GRACE_MS)
    const changed = langs.filter((l) => !behind.includes(l)).sort((a, b) => (a === latest.language ? -1 : b === latest.language ? 1 : 0))
    const ack = ackAt.get(group)
    const acked = !!ack && Date.parse(ack) >= latestMs
    let status: Status = 'aligned'
    if (list.length > 1 && behind.length > 0 && latest._updatedAt >= WATCH_FROM && now - latestMs >= GRACE_MS && !acked) status = 'todo'
    else if (list.length > 1 && acked) status = 'dismissed'
    else if (list.length > 1 && now - latestMs < GRACE_MS && behind.length > 0) status = 'pending'
    else if (behind.length > 0) status = 'old'
    const fr = versions.fr
    rows.push({ group, title: (fr || latest).title || group, legal: latest._type === 'legalPage', latestAt: latest._updatedAt, versions, changed, behind, status })
  }
  return rows.sort((a, b) => b.latestAt.localeCompare(a.latestAt))
}

function OpenButton({ doc, label, mode }: { doc: Doc; label: string; mode?: 'ghost' | 'default' }) {
  return (
    <IntentLink intent="edit" params={{ id: doc._id, type: doc._type }} style={{ textDecoration: 'none' }}>
      <Button as="span" text={label} tone={mode === 'ghost' ? 'default' : 'primary'} mode={mode || 'default'} icon={mode === 'ghost' ? undefined : TranslateIcon} fontSize={1} padding={2} />
    </IntentLink>
  )
}

export function PagesAAligner() {
  const client = useClient(API)
  const [data, setData] = useState<{ docs: Doc[]; acks: Ack[]; notes: Note[]; prev: Prev } | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [now, setNow] = useState(Date.now())

  // Publication précédente de chaque version (historique Sanity), seulement pour les pages publiées à plus d'1 h d'écart
  const loadPrev = useCallback(
    async (docs: Doc[]): Promise<Prev> => {
      const groups = new Map<string, Doc[]>()
      for (const d of docs) if (d.group) groups.set(d.group, [...(groups.get(d.group) || []), d])
      const needed = [...groups.values()]
        .filter((l) => l.length > 1 && Math.max(...l.map((d) => Date.parse(d._updatedAt))) - Math.min(...l.map((d) => Date.parse(d._updatedAt))) > GRACE_MS)
        .flat()
      const prev: Prev = {}
      const dataset = client.config().dataset
      await Promise.all(
        needed.map(async (d) => {
          const key = `${d._id}@${d._updatedAt}`
          if (!PREV_CACHE.has(key)) {
            try {
              const time = new Date(Date.parse(d._updatedAt) - 1000).toISOString()
              const res = await client.request<{ documents?: { _updatedAt?: string }[] }>({ uri: `/data/history/${dataset}/documents/${encodeURIComponent(d._id)}?time=${encodeURIComponent(time)}` })
              PREV_CACHE.set(key, res.documents?.[0]?._updatedAt || null)
            } catch {
              return
            }
          }
          prev[d._id] = PREV_CACHE.get(key)
        }),
      )
      return prev
    },
    [client],
  )

  const load = useCallback(() => {
    client
      .fetch<{ docs: Doc[]; acks: Ack[] | null; notes: Note[] | null }>(QUERY, { ackId: CHECK_ID })
      .then(async (r) => {
        const docs = r.docs || []
        setData({ docs, acks: r.acks || [], notes: r.notes || [], prev: await loadPrev(docs) })
        setNow(Date.now())
        setError('')
      })
      .catch(() => setError('Lecture impossible pour le moment. Cliquez sur « Actualiser ».'))
  }, [client, loadPrev])

  useEffect(() => {
    load()
    // Se met à jour à chaque publication d'une page, et chaque minute (délai d'une heure)
    let timer: ReturnType<typeof setTimeout> | undefined
    const sub = client.listen(`*[_type in ["page", "legalPage"] || _id == $ackId]`, { ackId: CHECK_ID }, { visibility: 'query' }).subscribe(() => {
      clearTimeout(timer)
      timer = setTimeout(load, 1500)
    })
    const tick = setInterval(() => setNow(Date.now()), 60_000)
    return () => {
      sub.unsubscribe()
      clearTimeout(timer)
      clearInterval(tick)
    }
  }, [client, load])

  const rows = useMemo(() => (data ? computeRows(data.docs, data.acks, now, data.prev) : []), [data, now])
  const todos = rows.filter((r) => r.status === 'todo')
  const pending = rows.filter((r) => r.status === 'pending')

  const notes = (data?.notes || []).filter((n) => !n.doneAt && n.points?.length && rows.some((r) => r.group === n.group))

  const closeNote = async (key: string) => {
    setBusy(key)
    try {
      await client.patch(CHECK_ID).set({ [`notes[_key=="${key}"].doneAt`]: new Date().toISOString() }).commit()
      load()
    } catch {
      setError('Enregistrement impossible. Réessayez dans un instant.')
    } finally {
      setBusy('')
    }
  }

  const saveAcks = async (group: string, at: string | null) => {
    setBusy(group)
    try {
      const current = ((await client.fetch<Ack[] | null>(`*[_id == $c][0].acks`, { c: CHECK_ID })) || []).filter((a) => a.group && a.group !== group)
      if (at) current.push({ _key: Math.random().toString(36).slice(2, 12), group, at })
      await client.transaction().createIfNotExists({ _id: CHECK_ID, _type: 'translationCheck', acks: [] }).patch(CHECK_ID, (p) => p.set({ acks: current })).commit()
      load()
    } catch {
      setError('Enregistrement impossible. Réessayez dans un instant.')
    } finally {
      setBusy('')
    }
  }

  if (!data && !error) {
    return (
      <Flex align="center" justify="center" padding={5}>
        <Spinner muted />
      </Flex>
    )
  }

  return (
    <Box padding={4} style={{ maxWidth: 1000 }}>
      <Stack space={5}>
        <Stack space={3}>
          <Flex align="center" justify="space-between" gap={3}>
            <Heading size={2}>Pages à aligner</Heading>
            <Button text="Actualiser" icon={RefreshIcon} mode="ghost" fontSize={1} padding={2} onClick={load} />
          </Flex>
          <Text size={1} muted>
            Chaque page existe en Français, English et Italiano. Toute modification faite dans une langue (texte, image, bloc ajouté, déplacé ou masqué…) doit être refaite dans les
            deux autres. Même liste que la page « Pages à aligner » de l’Admin.
          </Text>
          {error && (
            <Card padding={3} radius={2} tone="critical">
              <Text size={1}>{error}</Text>
            </Card>
          )}
        </Stack>

        <Stack space={3}>
          <Heading size={1}>À aligner ({todos.length})</Heading>
          {todos.length === 0 ? (
            <Text size={1} muted>
              Toutes les pages sont alignées.
            </Text>
          ) : (
            <>
              <Text size={1} muted>
                Modifiées dans une langue depuis plus d’une heure, pas encore dans les autres. Ouvrez chaque version, faites la même modification, puis Publish : la ligne disparaît
                d’elle-même. Si la modification ne concernait qu’une langue, cliquez sur « Rien à reporter ».
              </Text>
              {todos.map((r) => (
                <Card key={r.group} padding={3} radius={2} border tone="primary">
                  <Stack space={3}>
                    <Stack space={2}>
                      <Text size={1} weight="semibold">
                        {r.title}
                        {r.legal ? ' · page juridique' : ''}
                      </Text>
                      <Text size={1}>Modifiée : {r.changed.map((l) => `${LANG[l]} (${dateFr(r.versions[l]?._updatedAt)})`).join(', ')}</Text>
                      <Text size={1}>À mettre à jour : {r.behind.map((l) => LANG[l]).join(', ')}</Text>
                    </Stack>
                    <Flex gap={2} wrap="wrap" align="center">
                      {r.changed.map((l) => r.versions[l] && <OpenButton key={l} doc={r.versions[l]!} label={`Voir ${LANG[l]} (modifiée)`} mode="ghost" />)}
                      {r.behind.map((l) => r.versions[l] && <OpenButton key={l} doc={r.versions[l]!} label={`Ouvrir ${LANG[l]}`} />)}
                      <Button text="Rien à reporter" mode="ghost" fontSize={1} padding={2} disabled={busy === r.group} onClick={() => saveAcks(r.group, r.latestAt)} />
                      <a href="https://roadtrip.anabo.mg/admin/traductions#tr-a-aligner" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                        <Button as="span" text="Préparer l’alignement automatique (Admin)" mode="ghost" tone="primary" fontSize={1} padding={2} />
                      </a>
                    </Flex>
                  </Stack>
                </Card>
              ))}
            </>
          )}
        </Stack>

        {notes.length > 0 && (
          <Stack space={3}>
            <Heading size={1}>À vérifier ({notes.length})</Heading>
            <Text size={1} muted>
              Différences repérées entre les langues (photos, descriptions, blocs masqués). Ouvrez la version concernée, corrigez si besoin, puis Publish. Ensuite, cliquez sur « C’est
              corrigé ». Si la page passe dans « À aligner » après votre correction, cliquez sur « Rien à reporter ».
            </Text>
            {notes.map((n) => {
              const r = rows.find((x) => x.group === n.group)!
              return (
                <Card key={n._key} padding={3} radius={2} border>
                  <Stack space={3}>
                    <Text size={1} weight="semibold">
                      {r.title}
                    </Text>
                    {(n.points || []).map((p, i) => (
                      <Text key={i} size={1} style={{ whiteSpace: 'pre-line' }}>
                        • {p}
                      </Text>
                    ))}
                    <Flex gap={2} wrap="wrap" align="center">
                      {ORDER.map((l) => r.versions[l] && <OpenButton key={l} doc={r.versions[l]!} label={`Ouvrir ${LANG[l]}`} />)}
                      <Button text="C’est corrigé" mode="ghost" fontSize={1} padding={2} disabled={busy === n._key} onClick={() => closeNote(n._key)} />
                    </Flex>
                  </Stack>
                </Card>
              )
            })}
          </Stack>
        )}

        {pending.length > 0 && (
          <Stack space={3}>
            <Heading size={1}>En cours ({pending.length})</Heading>
            <Text size={1} muted>
              Modifiées il y a moins d’une heure : les autres langues sont peut-être en train d’être faites. Sans nouvelle publication, elles passeront dans « À aligner ».
            </Text>
            {pending.map((r) => (
              <Card key={r.group} padding={3} radius={2} border tone="caution">
                <Flex gap={3} wrap="wrap" align="center" justify="space-between">
                  <Stack space={2}>
                    <Text size={1} weight="semibold">
                      {r.title}
                    </Text>
                    <Text size={1}>Pas encore faites : {r.behind.map((l) => LANG[l]).join(', ')}</Text>
                  </Stack>
                  <Flex gap={2} wrap="wrap">
                    {r.behind.map((l) => r.versions[l] && <OpenButton key={l} doc={r.versions[l]!} label={`Ouvrir ${LANG[l]}`} />)}
                  </Flex>
                </Flex>
              </Card>
            ))}
          </Stack>
        )}

        <Stack space={3}>
          <Heading size={1}>Toutes les pages ({rows.length})</Heading>
          <Text size={1} muted>
            De la plus récemment modifiée à la plus ancienne. Chaque date est la dernière publication de la langue ; un clic l’ouvre. En gras : la langue à mettre à jour. « Écart
            ancien » : versions publiées à des dates différentes avant le 21/12/2026 (pas d’alerte).
          </Text>
          <Card radius={2} border style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 640, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Page', ...ORDER.map((l) => LANG[l]), 'État'].map((h) => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 12px', borderBottom: '1px solid var(--card-border-color)' }}>
                      <Text size={0} weight="semibold" muted>
                        {h}
                      </Text>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.group} style={{ verticalAlign: 'top' }}>
                    <td style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border-color)' }}>
                      <Text size={1}>
                        {r.title}
                        {r.legal ? ' · page juridique' : ''}
                      </Text>
                    </td>
                    {ORDER.map((l) => {
                      const v = r.versions[l]
                      const late = r.behind.includes(l) && (r.status === 'todo' || r.status === 'pending')
                      return (
                        <td key={l} style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border-color)', whiteSpace: 'nowrap' }}>
                          {v ? (
                            <IntentLink intent="edit" params={{ id: v._id, type: v._type }} style={{ textDecoration: 'none' }}>
                              <Text size={1} weight={late ? 'bold' : 'regular'} style={{ color: late ? 'var(--card-link-color, #2276fc)' : undefined }}>
                                {dateFr(v._updatedAt)}
                              </Text>
                            </IntentLink>
                          ) : (
                            <Text size={1} muted>
                              absente
                            </Text>
                          )}
                        </td>
                      )
                    })}
                    <td style={{ padding: '8px 12px', borderBottom: '1px solid var(--card-border-color)', whiteSpace: 'nowrap' }}>
                      <Stack space={2}>
                        <Box>
                          <Badge tone={STATUS[r.status].tone} fontSize={0}>
                            {STATUS[r.status].label}
                          </Badge>
                        </Box>
                        {r.status === 'dismissed' && (
                          <Box>
                            <Button text="Remettre à aligner" mode="bleed" tone="primary" fontSize={0} padding={1} disabled={busy === r.group} onClick={() => saveAcks(r.group, null)} />
                          </Box>
                        )}
                      </Stack>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </Stack>
      </Stack>
    </Box>
  )
}
