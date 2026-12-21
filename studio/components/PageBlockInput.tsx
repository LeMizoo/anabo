import { useState, type ChangeEvent } from 'react'
import { Box, Button, Card, Select, Stack, Text } from '@sanity/ui'
import { PatchEvent, set, type ObjectInputProps } from 'sanity'
import { BLOCK_META } from '../schemas/blockMeta'

/** Types entre lesquels un bloc peut être converti (champs communs conservés). */
const CONVERTIBLE = [
  'heroBlock', 'headingBlock', 'textMediaBlock', 'alternatingBlock', 'imageBlock', 'cardsBlock', 'featuresBlock',
  'commitmentsBlock', 'galleryBlock', 'puzzleGalleryBlock', 'imageMarqueeBlock', 'slider3dBlock', 'testimonialBlock',
  'tripadvisorBlock', 'faqBlock', 'ctaBlock', 'contactFormBlock',
]

/**
 * Contenu du bloc, puis, replié en bas, « Changer le type du bloc » (rarement utile : ne doit pas encombrer la saisie).
 */
export function PageBlockInput(props: ObjectInputProps) {
  const currentType = props.schemaType.name
  const [open, setOpen] = useState(false)

  function handleTypeChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextType = event.currentTarget.value
    if (nextType === currentType) return
    props.onChange(PatchEvent.from(set({ ...(props.value ?? {}), _type: nextType })))
  }

  return (
    <Stack space={4}>
      {props.renderDefault(props)}
      {CONVERTIBLE.includes(currentType) && (
        <Card padding={3} radius={2} tone="transparent" border>
          {open ? (
            <Stack space={3}>
              <Text size={1} weight="semibold">Changer le type du bloc</Text>
              <Select aria-label="Type du bloc" value={currentType} onChange={handleTypeChange} disabled={props.readOnly} fontSize={1} padding={3}>
                {CONVERTIBLE.map((value) => (
                  <option key={value} value={value}>{BLOCK_META[value]?.title || value}</option>
                ))}
              </Select>
              <Text muted size={1}>Les champs communs sont conservés ; les champs propres à l’ancien type peuvent disparaître.</Text>
            </Stack>
          ) : (
            <Box>
              <Button mode="bleed" fontSize={1} padding={2} text="Changer le type du bloc…" onClick={() => setOpen(true)} disabled={props.readOnly} />
            </Box>
          )}
        </Card>
      )}
    </Stack>
  )
}
