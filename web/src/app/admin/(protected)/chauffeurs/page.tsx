import { redirect } from 'next/navigation'

type Props = { searchParams: Promise<Record<string, string | undefined>> }

/** Ancienne adresse : Chauffeurs & véhicules est devenu l'onglet Chauffeurs de Parc et chauffeurs. */
export default async function OldDriversPage({ searchParams }: Props) {
  const params = new URLSearchParams(Object.entries(await searchParams).filter((e): e is [string, string] => typeof e[1] === 'string'))
  params.set('onglet', 'chauffeurs')
  redirect(`/admin/parc?${params.toString()}`)
}
