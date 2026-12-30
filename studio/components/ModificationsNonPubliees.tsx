import { useCallback, useEffect, useState } from 'react'
import { Badge, Box, Button, Card, Flex, Heading, Spinner, Stack, Text } from '@sanity/ui'
import { EditIcon, RefreshIcon } from '@sanity/icons'
import { useClient, useSchema } from 'sanity'
import { IntentLink } from 'sanity/router'
import { describeChanges, titleOf, type SchemaNode } from '../lib/draftChanges'

/**
 * « Modifications non publiées » (30/12/2026) : tous les brouillons, de tous les types de contenu, avec ce qui change
 * par rapport à la version en ligne. Lecture seule : publier ou annuler se fait dans la fiche (Publish, Discard changes),
 * pour garder les contrôles de Studio.
 */

const API = { apiVersion: '2024-10-06' }
const RAW = { perspective: 'raw' as const }
const DRAFTS = '*[_id in path("drafts.**")] | order(_updatedAt desc)'
const PUBLISHED = '*[_id in $ids]'
const MAX_LINES = 8
const LANG: Record<string, string> = { fr: 'Français', en: 'English', it: 'Italiano' }

type Doc = { _id: string; _type: string; _updatedAt: string; language?: string } & Record<string, unknown>
type Row = { id: string; type: string; typeTitle: string; title: string; language?: string; at: string; isNew: boolean; changes: string[] }

const dateFr = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Indian/Antananarivo' })

export function ModificationsNonPubliees() {
  const client = useClient(API)
  const schema = useSchema()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})

  const load = useCallback(async () => {
    try {
      const drafts = await client.fetch<Doc[]>(DRAFTS, {}, RAW)
      const ids = drafts.map((d) => d._id.replace(/^drafts\./, ''))
      const online = ids.length ? await client.fetch<Doc[]>(PUBLISHED, { ids }, RAW) : []
      const byId = new Map(online.map((d) => [d._id, d]))
      setRows(
        drafts.flatMap((d) => {
          const type = schema.get(d._type) as unknown as SchemaNode | undefined
          // Documents techniques de Sanity (sans fiche dans Studio)
          if (!type) return []
          const id = d._id.replace(/^drafts\./, '')
          const published = byId.get(id)
          const typeTitle = type.title || d._type
          return [{ id, type: d._type, typeTitle, title: titleOf(d, type) || typeTitle, language: d.language, at: d._updatedAt, isNew: !published, changes: published ? describeChanges(published, d, type) : [] }]
        }),
      )
      setError('')
    } catch {
      setError('Lecture impossible pour le moment. Cliquez sur « Actualiser ».')
    }
  }, [client, schema])

  useEffect(() => {
    load()
    // Se met à jour pendant la saisie et après chaque Publish
    let timer: ReturnType<typeof setTimeout> | undefined
    const sub = client.listen('*[_id in path("drafts.**")]', {}, { visibility: 'query', includeResult: false }).subscribe({
      next: () => {
        clearTimeout(timer)
        timer = setTimeout(load, 1500)
      },
      error: () => setError('Mise à jour automatique arrêtée. Cliquez sur « Actualiser ».'),
    })
    return () => {
      sub.unsubscribe()
      clearTimeout(timer)
    }
  }, [client, load])

  if (!rows && !error) {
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
            <Heading size={2}>Modifications non publiées{rows ? ` (${rows.length})` : ''}</Heading>
            <Button text="Actualiser" icon={RefreshIcon} mode="ghost" fontSize={1} padding={2} onClick={load} />
          </Flex>
          <Text size={1} muted>
            Tout ce qui a été modifié dans Studio et n’est pas encore sur le site. Ouvre la fiche, relis, puis clique sur « Publish » pour mettre en ligne. Pour abandonner, ouvre le menu
            à côté de « Publish » et choisis « Discard changes ». La ligne disparaît ensuite d’elle-même.
          </Text>
          {error && (
            <Card padding={3} radius={2} tone="critical">
              <Text size={1}>{error}</Text>
            </Card>
          )}
        </Stack>

        {rows?.length === 0 && (
          <Card padding={4} radius={2} border tone="positive">
            <Text size={1}>Tout est publié : le site montre la dernière version de chaque contenu.</Text>
          </Card>
        )}

        {!!rows?.length && (
          <Stack space={3}>
            {rows.map((r) => {
              const lines = open[r.id] ? r.changes : r.changes.slice(0, MAX_LINES)
              const hidden = r.changes.length - lines.length
              return (
                <Card key={r.id} padding={3} radius={2} border>
                  <Flex gap={3} align="flex-start" justify="space-between" wrap="wrap">
                    <Stack space={3} flex={1} style={{ minWidth: 220 }}>
                      <Flex gap={2} align="center" wrap="wrap">
                        <Text size={1} weight="semibold">
                          {r.title}
                        </Text>
                        {r.isNew ? (
                          <Badge tone="primary" fontSize={0}>
                            Jamais publié
                          </Badge>
                        ) : r.changes.length === 0 ? (
                          <Badge fontSize={0}>Aucune différence</Badge>
                        ) : (
                          <Badge tone="caution" fontSize={0}>
                            Modifié
                          </Badge>
                        )}
                      </Flex>
                      <Text size={1} muted>
                        {[r.typeTitle, r.language && (LANG[r.language] || r.language), `modifié le ${dateFr(r.at)}`].filter(Boolean).join(' · ')}
                      </Text>
                      {r.isNew && <Text size={1}>Nouveau contenu : il n’existe pas encore sur le site.</Text>}
                      {!r.isNew && r.changes.length === 0 && <Text size={1}>Identique à la version en ligne : tu peux choisir « Discard changes » sans rien perdre.</Text>}
                      {lines.map((line, i) => (
                        <Text key={i} size={1} style={{ overflowWrap: 'anywhere' }}>
                          • {line}
                        </Text>
                      ))}
                      {(hidden > 0 || open[r.id]) && (
                        <Box>
                          <Button
                            text={hidden > 0 ? `Voir les ${hidden} autres` : 'Réduire'}
                            mode="bleed"
                            fontSize={1}
                            padding={2}
                            onClick={() => setOpen((o) => ({ ...o, [r.id]: !o[r.id] }))}
                          />
                        </Box>
                      )}
                    </Stack>
                    <IntentLink intent="edit" params={{ id: r.id, type: r.type }} style={{ textDecoration: 'none' }}>
                      <Button as="span" text="Ouvrir" tone="primary" icon={EditIcon} fontSize={1} padding={2} />
                    </IntentLink>
                  </Flex>
                </Card>
              )
            })}
          </Stack>
        )}
      </Stack>
    </Box>
  )
}
