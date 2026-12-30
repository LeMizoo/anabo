import { redirect } from 'next/navigation'

type Props = { searchParams: Promise<Record<string, string | undefined>> }

/** Ancienne adresse : Prix et véhicules fait partie de Parc et chauffeurs. */
export default async function OldPricingPage({ searchParams }: Props) {
  const query = new URLSearchParams(Object.entries(await searchParams).filter((e): e is [string, string] => typeof e[1] === 'string')).toString()
  redirect(`/admin/parc${query ? `?${query}` : ''}`)
}
