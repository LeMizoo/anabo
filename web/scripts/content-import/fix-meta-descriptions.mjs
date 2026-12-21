// Raccourcit les Meta Description de plus de 160 caractères (publiées + brouillons), 21/12/2026.
import nextEnv from '@next/env'
import { createClient } from '@sanity/client'
nextEnv.loadEnvConfig(process.cwd())
const client = createClient({ projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID, dataset: process.env.NEXT_PUBLIC_SANITY_DATASET, apiVersion: '2024-10-06', useCdn: false, token: process.env.SANITY_API_WRITE_TOKEN })
const FIX = {
  '1af2bedd-51b5-499d-86ca-cfaf9ef8ae1b': 'Dalle escursioni nella foresta pluviale agli incontri lungo il Canale delle Pangalanes: un viaggio alla scoperta degli ecosistemi della costa Est.',
  '2ec4d1a2-6197-4c8d-a547-1fd144b0f488': 'Una domanda sul vostro viaggio o sul Madagascar? Scrivetemi o chiamatemi: vi rispondo personalmente e vi aiuto a preparare il vostro itinerario.',
  'b1776bd8-60f9-452c-82ba-d4b98391b208': 'Known as the Grand Sud, one of Madagascar’s most popular tours: the Tsiribihina river, the Tsingy, the coastal track from Morondava to Tulear and the RN7.',
  'circuit-extreme-sud-est-andohahela-fr': 'Une expédition de 8 à 10 jours vers le parc d’Andohahela, où la forêt tropicale rencontre la forêt épineuse, puis le littoral de l’Anosy à Fort-Dauphin.',
  'circuit-extreme-sud-est-andohahela-it': 'Una spedizione di 8-10 giorni verso il parco di Andohahela, dove la foresta tropicale incontra quella spinosa, poi la costa dell’Anosy a Fort-Dauphin.',
  'd910bc94-0ad8-4ac3-b924-365b49c99e02': 'Découvrez Madagascar avec moi, Vonjy, et mon équipe de chauffeurs-guides formés en tourisme : géographie, climat, histoire et photos de nos routes.',
  'f284a616-aed7-41d5-b35b-e4e8788b2dc2': 'Scoprite il Madagascar con me, Vonjy, e il mio team di autisti-guida formati nel turismo: geografia, clima, storia e foto delle nostre strade.',
  'df3af683-5086-48a6-bff9-a49d55064f28': 'Connu sous le nom de Grand Sud, l’un des circuits les plus prisés de Madagascar : la Tsiribihina, les Tsingy, la piste côtière de Morondava à Tuléar et la RN7.',
  'f8eb4da8-4190-43b0-ba19-3c435cfa9563': 'Des randonnées en forêt tropicale aux rencontres le long du canal des Pangalanes : un voyage au cœur des écosystèmes et des paysages de la côte Est.',
  'legacy-fr-faq': 'Location de voiture avec chauffeur-guide, circuits, tarifs, réservation, annulation : toutes les réponses pour préparer votre voyage à Madagascar.',
}
for (const [id, text] of Object.entries(FIX)) if (text.length > 160) throw new Error(`${id} : ${text.length} caractères`)
const existing = new Set(await client.fetch('*[_id in $ids]._id', { ids: Object.keys(FIX).flatMap((id) => [id, `drafts.${id}`]) }))
const tx = client.transaction()
for (const [id, text] of Object.entries(FIX)) {
  for (const docId of [id, `drafts.${id}`]) if (existing.has(docId)) tx.patch(docId, { set: { 'seo.metaDescription': text } })
}
const res = await tx.commit()
console.log(`${res.results.length} documents corrigés.`)
for (const [id, text] of Object.entries(FIX)) console.log(text.length, id)
