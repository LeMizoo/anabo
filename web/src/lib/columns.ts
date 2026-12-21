/**
 * Nombre de colonnes choisi dans Studio (Réglages de la section > Nombre de colonnes, 21/12/2026).
 * Une colonne sur téléphone, deux sur tablette, puis le nombre choisi sur grand écran. Vide = disposition d'origine.
 * Classes écrites en entier pour que Tailwind les garde.
 */
export type Columns = '1' | '2' | '3' | '4'

const GRID: Record<Columns, string> = {
  '1': 'grid-cols-1',
  '2': 'grid-cols-1 md:grid-cols-2',
  '3': 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  '4': 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
}
const MASONRY: Record<Columns, string> = {
  '1': 'columns-1',
  '2': 'columns-1 sm:columns-2',
  '3': 'columns-1 sm:columns-2 lg:columns-3',
  '4': 'columns-1 sm:columns-2 lg:columns-4',
}

export const gridColumns = (value: string | undefined, fallback: string) => (value && value in GRID ? GRID[value as Columns] : fallback)
export const masonryColumns = (value: string | undefined, fallback: string) => (value && value in MASONRY ? MASONRY[value as Columns] : fallback)
