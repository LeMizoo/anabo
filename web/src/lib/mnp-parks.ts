import type { Catalog, Park } from './content'

/*
 * Parcs gérés par Madagascar National Parks (MNP), avec leur page officielle sur parcs-madagascar.com
 * (autorisation du propriétaire du site). Saisis dans Sanity (« Parc MNP ») et reliés à chaque circuit
 * dans sa « Fiche circuit » : seulement les parcs cités dans ses textes comme étape ou visite.
 * Chiffres repris tels quels des « Chiffres clés » de chaque page officielle ; absent de la page = absent ici.
 */
export type { Park }

export function circuitParks(catalog: Catalog, slug: string): Park[] {
  return catalog.circuits[slug]?.parks ?? []
}
