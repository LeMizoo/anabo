import { useMemo, useState, type ChangeEvent } from 'react'
import { Box, Button, Card, Flex, Stack, Text, TextInput } from '@sanity/ui'
import { SearchIcon } from '@sanity/icons'
import type { ArrayOfObjectsInputProps } from 'sanity'
import { BLOCK_META } from '../schemas/blockMeta'

/**
 * Recherche d'un mot dans les blocs d'une page (21/12/2026) : titres, textes, questions de FAQ, boutons, textes
 * alternatifs… La liste des blocs reste entière (aucun risque pour l'ordre) ; un clic sur un résultat ouvre le bloc.
 */
type Item = { _key: string; _type: string; [field: string]: unknown }

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Tous les textes d'un bloc, sans les identifiants techniques ni les références d'images. */
function textsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) value.forEach((entry) => textsOf(entry, out))
  else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) if (!key.startsWith('_') && key !== 'asset' && key !== 'settings') textsOf(entry, out)
  }
  return out
}

function excerpt(text: string, query: string) {
  const at = normalize(text).indexOf(query)
  const start = Math.max(0, at - 40)
  const end = Math.min(text.length, at + query.length + 60)
  return `${start > 0 ? '…' : ''}${text.slice(start, end).replace(/\s+/g, ' ')}${end < text.length ? '…' : ''}`
}

export function ModulesArrayInput(props: ArrayOfObjectsInputProps) {
  const [query, setQuery] = useState('')
  const items = (props.value || []) as Item[]
  const needle = normalize(query.trim())

  const results = useMemo(() => {
    if (needle.length < 2) return []
    return items.flatMap((item, index) => {
      const hit = textsOf(item).find((text) => normalize(text).includes(needle))
      if (!hit) return []
      const meta = BLOCK_META[item._type]
      const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim() : meta?.title || item._type
      return [{ key: item._key, index, label: `${index + 1}. ${meta?.title || item._type}`, title, excerpt: excerpt(hit, needle) }]
    })
  }, [items, needle])

  return (
    <Stack space={3}>
      {items.length > 3 && (
        <Card padding={3} radius={2} tone="transparent" border>
          <Stack space={3}>
            <TextInput
              icon={SearchIcon}
              placeholder="Chercher un mot dans les blocs (ex. baobab, Isalo, Jour 3)"
              value={query}
              onChange={(event: ChangeEvent<HTMLInputElement>) => setQuery(event.currentTarget.value)}
              clearButton={query.length > 0}
              onClear={() => setQuery('')}
              fontSize={1}
            />
            {needle.length >= 2 && (
              <Text size={1} muted>
                {results.length === 0 ? 'Aucun bloc ne contient ce mot.' : `${results.length} bloc${results.length > 1 ? 's' : ''} sur ${items.length} : cliquez pour l’ouvrir.`}
              </Text>
            )}
            {results.map((result) => (
              <Button
                key={result.key}
                mode="ghost"
                padding={3}
                onClick={() => props.onItemOpen([...props.path, { _key: result.key }])}
                style={{ textAlign: 'left' }}
              >
                <Flex direction="column" gap={2}>
                  <Text size={1} weight="semibold">{result.label} · {result.title}</Text>
                  <Box>
                    <Text size={1} muted>{result.excerpt}</Text>
                  </Box>
                </Flex>
              </Button>
            ))}
          </Stack>
        </Card>
      )}
      {props.renderDefault(props)}
    </Stack>
  )
}
