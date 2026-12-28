import { useState } from 'react'
import { Button, Card, Flex, Stack, Text } from '@sanity/ui'
import { TranslateIcon } from '@sanity/icons'
import { useClient, type DocumentActionComponent } from 'sanity'
import { IntentLink } from 'sanity/router'

/**
 * Rappel des autres langues (28/12/2026). Chaque page existe en un document par langue (pages : même « Groupe de
 * traduction » ; pages juridiques : même « Page »). Après « Publish », une fenêtre liste les autres versions avec un
 * lien vers chacune, pour y faire la même modification. « Rien à reporter » le note pour l'Admin (document
 * `translationChecks`, lu par la page « Pages à aligner » de l'Admin) ; sans réponse, l'Admin le rappelle
 * une heure plus tard.
 */
export const TRANSLATED_TYPES = new Set(['page', 'legalPage'])

const LANG: Record<string, string> = { fr: 'Français', en: 'English', it: 'Italiano' }
const ORDER = ['fr', 'en', 'it']
const CHECK_ID = 'translationChecks'
const API = { apiVersion: '2024-10-06' }

type Sibling = { _id: string; _type: string; language?: string; title?: string; _updatedAt?: string }
type Pending = { group: string; groupKey: string; language: string; title: string; prevPublished?: string; siblings: Sibling[] | null; saving?: boolean; error?: string }
const GRACE_MS = 60 * 60 * 1000

const dateFr = (iso?: string) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Indian/Antananarivo' }) : '—'

export function withTranslationReminder(publish: DocumentActionComponent): DocumentActionComponent {
  const Wrapped: DocumentActionComponent = (props) => {
    const original = publish(props)
    const client = useClient(API)
    const [pending, setPending] = useState<Pending | null>(null)

    if (!original) return original
    const doc = (props.draft || props.published) as Record<string, unknown> | null
    const language = typeof doc?.language === 'string' ? doc.language : ''
    const groupValue = props.type === 'page' ? doc?.translationGroup : doc?.key
    const group = typeof groupValue === 'string' ? groupValue : ''

    const close = () => setPending(null)

    const loadSiblings = (state: Pending) => {
      client
        .fetch<Sibling[]>(
          `*[_type == $type && !(_id in path("drafts.**")) && _id != $id && language != $lang && select($type == "page" => translationGroup == $g, key == $g)]{ _id, _type, language, title, _updatedAt }`,
          { type: props.type, id: props.id, lang: state.language, g: state.group },
        )
        .then((list) => {
          const siblings = list.sort((a, b) => ORDER.indexOf(a.language || '') - ORDER.indexOf(b.language || ''))
          // Rattrapage : cette version était en retard sur une autre langue (publiée plus d'1 h après sa version
          // précédente) ; c'est un alignement, pas une modification à reporter : pas de rappel
          const prevMs = state.prevPublished ? Date.parse(state.prevPublished) : NaN
          const catchUp = !Number.isNaN(prevMs) && siblings.some((x) => x._updatedAt && Date.parse(x._updatedAt) > prevMs + GRACE_MS)
          // Une seule langue pour cette page, ou rattrapage : pas de rappel
          setPending((cur) => (cur && siblings.length > 0 && !catchUp ? { ...cur, siblings } : null))
        })
        .catch(() => setPending(null))
    }

    // « Rien à reporter » : mémorise la date de publication de cette version pour l'Admin
    const nothingToTranslate = async (state: Pending) => {
      setPending({ ...state, saving: true, error: undefined })
      try {
        const at = (await client.fetch<string | null>(`*[_id == $id][0]._updatedAt`, { id: props.id })) || new Date().toISOString()
        const acks = ((await client.fetch<{ group?: string; at?: string; _key?: string }[] | null>(`*[_id == $c][0].acks`, { c: CHECK_ID })) || []).filter(
          (a) => a.group && a.group !== state.groupKey,
        )
        acks.push({ _key: Math.random().toString(36).slice(2, 12), group: state.groupKey, at })
        await client
          .transaction()
          .createIfNotExists({ _id: CHECK_ID, _type: 'translationCheck', acks: [] })
          .patch(CHECK_ID, (p) => p.set({ acks }))
          .commit()
        close()
      } catch {
        setPending({ ...state, saving: false, error: 'Enregistrement impossible. Fermez cette fenêtre : l’Admin vous le rappellera.' })
      }
    }

    return {
      ...original,
      onHandle: () => {
        original.onHandle?.()
        if (!language || !group) return
        const state: Pending = {
          group,
          groupKey: `${props.type === 'page' ? 'page' : 'legal'}:${group}`,
          language,
          title: typeof doc?.title === 'string' ? doc.title : group,
          prevPublished: typeof props.published?._updatedAt === 'string' ? props.published._updatedAt : undefined,
          siblings: null,
        }
        setPending(state)
        loadSiblings(state)
      },
      dialog:
        pending && pending.siblings
          ? {
              type: 'dialog',
              header: 'Pensez aux autres langues',
              onClose: close,
              content: (
                <Stack space={4}>
                  <Text size={1}>
                    Vous venez de publier la version <strong>{LANG[pending.language] || pending.language}</strong> de « {pending.title} ». Faites la même modification (texte, image,
                    bloc ajouté, déplacé ou masqué…) dans les autres langues, puis Publish :
                  </Text>
                  <Stack space={2}>
                    {pending.siblings.map((s) => (
                      <Card key={s._id} padding={3} radius={2} border>
                        <Flex align="center" justify="space-between" gap={3}>
                          <Stack space={2}>
                            <Text size={1} weight="semibold">
                              {LANG[s.language || ''] || s.language} · {s.title || '—'}
                            </Text>
                            <Text size={0} muted>
                              Dernière publication : {dateFr(s._updatedAt)}
                            </Text>
                          </Stack>
                          <IntentLink intent="edit" params={{ id: s._id, type: s._type }} onClick={close} style={{ textDecoration: 'none' }}>
                            <Button as="span" text={`Ouvrir ${LANG[s.language || ''] || s.language}`} tone="primary" icon={TranslateIcon} fontSize={1} padding={2} />
                          </IntentLink>
                        </Flex>
                      </Card>
                    ))}
                  </Stack>
                  <Text size={0} muted>
                    Sinon, l’Admin le rappellera dans « Pages à aligner » une heure après la publication.
                  </Text>
                  {pending.error && (
                    <Text size={1} style={{ color: 'var(--card-badge-critical-dot-color, #c00)' }}>
                      {pending.error}
                    </Text>
                  )}
                  <Flex gap={2} justify="flex-end">
                    <Button text="Rien à reporter" mode="ghost" fontSize={1} disabled={pending.saving} onClick={() => nothingToTranslate(pending)} />
                    <Button text="Plus tard" mode="bleed" fontSize={1} onClick={close} />
                  </Flex>
                </Stack>
              ),
            }
          : original.dialog,
    }
  }
  Wrapped.action = publish.action
  return Wrapped
}
