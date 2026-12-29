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

/**
 * Envies auxquelles répond chaque circuit, d'après les rubriques « Intérêts » et « Points forts » de sa page.
 * Valeurs de départ : la case « Envies » de la « Fiche circuit » (Sanity) les remplace dès qu'elle est remplie.
 */
export const DEFAULT_CIRCUIT_INTERESTS: Record<string, InterestCode[]> = {
  'sud-et-rn7': ['nature', 'faune', 'culture', 'photo', 'plages'],
  'cote-est-et-lemuriens': ['nature', 'faune', 'plages', 'culture', 'photo', 'randonnee', 'detente'],
  'baobab-et-tsingy': ['nature', 'photo', 'randonnee'],
  'circuit-nord-et-nosibe': ['nature', 'faune', 'plages', 'detente'],
  'ampefy-et-la-campagne': ['culture', 'photo', 'randonnee', 'detente'],
  'lemuriens-et-circuit-vers-l-est': ['nature', 'faune', 'photo', 'randonnee'],
  'voyage-hors-route-et-baobabs': ['nature', 'faune', 'culture', 'photo', 'randonnee', 'plages'],
  'circuit-safari-en-voiture': ['nature', 'faune', 'culture', 'randonnee'],
  'train-manakara': ['culture', 'randonnee'],
  'birding-tour': ['nature', 'faune', 'photo'],
  'sud-sauvage-tsimanampesotse': ['nature', 'faune', 'culture', 'photo', 'randonnee'],
  'expedition-nord-ouest-baly-namoroka': ['nature', 'faune', 'culture', 'photo', 'randonnee'],
  'andringitra-pic-boby': ['randonnee', 'nature', 'faune', 'photo', 'culture'],
  'extreme-sud-est-andohahela': ['nature', 'faune', 'plages', 'culture', 'photo', 'randonnee', 'detente'],
}

/** Plafond par personne de chaque budget (sans plafond : « Plus de 3 500 € » et « Je ne sais pas encore »). */
const BUDGET_MAX: Partial<Record<BudgetCode, number>> = { 'moins-1000': 1000, '1000-2000': 2000, '2000-3500': 3500 }

export type CircuitCandidate = { slug: string; interests: readonly string[]; order: number; pricePerPerson: number | null }
export type RankedCircuit = { slug: string; matched: InterestCode[]; overBudget: boolean }

/**
 * Circuits les plus proches des envies : d'abord ceux qui en couvrent le plus, puis les plus ciblés, puis l'ordre du site.
 * Budget : le prix (voiture, chauffeur-guide, carburant) ne couvre pas tout le voyage ; un circuit dont la seule part
 * voiture dépasse déjà le budget passe donc après les autres, sans jamais être caché.
 */
export function rankCircuits(candidates: CircuitCandidate[], interests: readonly string[], budget?: string, limit = 3): RankedCircuit[] {
  const wanted = INTEREST_CODES.filter((code) => interests.includes(code))
  const max = BUDGET_MAX[budget as BudgetCode]
  return candidates
    .map((c) => ({
      ...c,
      matched: wanted.filter((code) => c.interests.includes(code)),
      overBudget: max !== undefined && c.pricePerPerson !== null && c.pricePerPerson > max,
    }))
    .filter((c) => c.matched.length > 0)
    .sort((a, b) =>
      Number(a.overBudget) - Number(b.overBudget) ||
      b.matched.length - a.matched.length ||
      a.interests.length - b.interests.length ||
      a.order - b.order)
    .slice(0, limit)
    .map(({ slug, matched, overBudget }) => ({ slug, matched, overBudget }))
}

/** Lignes ajoutées au message de la demande, en français pour l'équipe. */
export function tripPreferencesNote(interests: readonly string[] | undefined, budget: string | undefined): string {
  const lines: string[] = []
  const chosen = INTERESTS.filter((i) => interests?.includes(i.code)).map((i) => i.label.fr)
  if (chosen.length) lines.push(`Centres d’intérêt : ${chosen.join(', ')}`)
  const b = BUDGETS.find((x) => x.code === budget)
  if (b) lines.push(`Budget par personne (hors vols) : ${b.label.fr}`)
  return lines.join('\n')
}
