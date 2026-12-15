/**
 * Centres d'intérêt et budget de la demande de devis (sûr côté client).
 * Enregistrés en français dans le message de la demande (comme le transfert et la formule Nosy Be) : visibles dans la fiche,
 * les e-mails et le suivi, sans colonne de base de données.
 */
type L = { fr: string; en: string; it: string }

export const INTERESTS = [
  { code: 'nature', label: { fr: 'Nature et parcs', en: 'Nature and parks', it: 'Natura e parchi' } },
  { code: 'faune', label: { fr: 'Lémuriens et faune', en: 'Lemurs and wildlife', it: 'Lemuri e fauna' } },
  { code: 'plages', label: { fr: 'Plages et îles', en: 'Beaches and islands', it: 'Spiagge e isole' } },
  { code: 'culture', label: { fr: 'Culture et rencontres avec les habitants', en: 'Culture and meeting local people', it: 'Cultura e incontri con gli abitanti' } },
  { code: 'photo', label: { fr: 'Photographie', en: 'Photography', it: 'Fotografia' } },
  { code: 'randonnee', label: { fr: 'Randonnée et aventure', en: 'Hiking and adventure', it: 'Escursioni e avventura' } },
  { code: 'detente', label: { fr: 'Détente', en: 'Relaxation', it: 'Relax' } },
] as const satisfies readonly { code: string; label: L }[]

export const BUDGETS = [
  { code: 'moins-1000', label: { fr: 'Moins de 1 000 €', en: 'Under €1,000', it: 'Meno di 1.000 €' } },
  { code: '1000-2000', label: { fr: '1 000 à 2 000 €', en: '€1,000 to €2,000', it: 'Da 1.000 a 2.000 €' } },
  { code: '2000-3500', label: { fr: '2 000 à 3 500 €', en: '€2,000 to €3,500', it: 'Da 2.000 a 3.500 €' } },
  { code: 'plus-3500', label: { fr: 'Plus de 3 500 €', en: 'Over €3,500', it: 'Più di 3.500 €' } },
  { code: 'inconnu', label: { fr: 'Je ne sais pas encore', en: 'Not sure yet', it: 'Non lo so ancora' } },
] as const satisfies readonly { code: string; label: L }[]

export type InterestCode = (typeof INTERESTS)[number]['code']
export type BudgetCode = (typeof BUDGETS)[number]['code']
export const INTEREST_CODES = INTERESTS.map((i) => i.code) as [InterestCode, ...InterestCode[]]
export const BUDGET_CODES = BUDGETS.map((b) => b.code) as [BudgetCode, ...BudgetCode[]]

/** Lignes ajoutées au message de la demande, en français pour l'équipe. */
export function tripPreferencesNote(interests: readonly string[] | undefined, budget: string | undefined): string {
  const lines: string[] = []
  const chosen = INTERESTS.filter((i) => interests?.includes(i.code)).map((i) => i.label.fr)
  if (chosen.length) lines.push(`Centres d’intérêt : ${chosen.join(', ')}`)
  const b = BUDGETS.find((x) => x.code === budget)
  if (b) lines.push(`Budget par personne (hors vols) : ${b.label.fr}`)
  return lines.join('\n')
}
