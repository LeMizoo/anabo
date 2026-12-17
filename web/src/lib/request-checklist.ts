import { BUDGETS } from '@/lib/trip-preferences'

/**
 * « Honorer la demande » : chaque souhait du client, face à ce que nous proposons.
 * Statut calculé quand la fiche permet de le vérifier (durée, dates, véhicule, budget),
 * sinon case à cocher par l'équipe (centres d'intérêt, offre, message).
 */
export type ChecklistItem = {
  key: 'duree' | 'periode' | 'voyageurs' | 'interets' | 'budget' | 'offre' | 'message'
  label: string
  /** Ce que le client a demandé */
  asked: string
  /** Ce que nous proposons (ou ce qu'il reste à faire) */
  answer: string
  /** true : honoré ; false : à faire */
  ok: boolean
  /** Point coché à la main par l'équipe (sinon calculé) */
  manual: boolean
}

type ChecklistInput = {
  message: string | null
  adults: number
  children: number
  vehicleLabel: string | null
  vehicleCount: number
  startDate: Date | null
  endDate: Date | null
  /** Jours demandés par le client (saisis, dates ou message) */
  requestedDays: number | null
  programmeDays: number
  selectedDurationDays: number | null
  /** Montant validé, sinon calculé */
  amount: { total: number; currency: string } | null
  checks: Record<string, boolean>
}

const OFFER_LINE = /^(Offre souhaitée|Requested offer|Offerta richiesta|Escapade souhaitée|Requested short trip|Fuga richiesta)\s*:\s*(.+)$/im
const INTEREST_LINE = /^Centres d’intérêt\s*:\s*(.+)$/m
const BUDGET_LINE = /^Budget par personne \(hors vols\)\s*:\s*(.+)$/m
/** Plafond de chaque tranche de budget par personne (null : pas de plafond ou inconnu) */
const BUDGET_MAX: Record<string, number | null> = { 'moins-1000': 1000, '1000-2000': 2000, '2000-3500': 3500, 'plus-3500': null, inconnu: null }

const fmtDate = (d: Date) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d)
const money = (n: number, currency: string) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n)

/** Texte libre du client, sans les lignes ajoutées par le formulaire (intérêts, budget, offre). */
function freeText(message: string) {
  return message
    .split('\n')
    .filter((l) => !OFFER_LINE.test(l) && !INTEREST_LINE.test(l) && !BUDGET_LINE.test(l))
    .join('\n')
    .trim()
}

export function buildRequestChecklist(q: ChecklistInput): ChecklistItem[] {
  const items: ChecklistItem[] = []
  const message = q.message || ''

  // 1. Durée : jours demandés face au programme (sinon à la durée retenue)
  const ours = q.programmeDays || q.selectedDurationDays || null
  items.push({
    key: 'duree',
    label: 'Durée',
    asked: q.requestedDays ? `${q.requestedDays} jours` : 'non précisée',
    answer: ours ? `${ours} jours${q.programmeDays ? ' (programme)' : ' (durée retenue)'}` : 'programme ou durée retenue à préparer',
    ok: !!q.requestedDays && !!ours && ours === q.requestedDays,
    manual: false,
  })

  // 2. Période : dates du voyage renseignées
  items.push({
    key: 'periode',
    label: 'Dates',
    asked: q.startDate ? `${fmtDate(q.startDate)} → ${q.endDate ? fmtDate(q.endDate) : '?'}` : 'voir son message',
    answer: q.startDate ? `départ le ${fmtDate(q.startDate)}` : 'dates à confirmer avec le client, puis à saisir (rubrique 06, « Modifier le voyage »)',
    ok: !!q.startDate,
    manual: false,
  })

  // 3. Voyageurs et véhicule
  items.push({
    key: 'voyageurs',
    label: 'Voyageurs et véhicule',
    asked: `${q.adults} adulte${q.adults > 1 ? 's' : ''}${q.children ? `, ${q.children} enfant${q.children > 1 ? 's' : ''}` : ''}`,
    answer: q.vehicleLabel ? `${q.vehicleLabel}${q.vehicleCount > 1 ? ` × ${q.vehicleCount}` : ''}` : 'véhicule à choisir',
    ok: !!q.vehicleLabel,
    manual: false,
  })

  // 4. Centres d'intérêt (formulaire du site) : à cocher
  const interests = message.match(INTEREST_LINE)?.[1]?.trim()
  if (interests) {
    items.push({ key: 'interets', label: 'Centres d’intérêt', asked: interests, answer: 'pris en compte dans le programme', ok: !!q.checks.interets, manual: true })
  }

  // 5. Budget par personne : comparé au montant du devis divisé par le nombre de voyageurs
  const budgetLabel = message.match(BUDGET_LINE)?.[1]?.trim()
  if (budgetLabel) {
    const code = BUDGETS.find((b) => b.label.fr === budgetLabel)?.code
    const max = code ? BUDGET_MAX[code] : null
    const people = Math.max(1, q.adults + q.children)
    const perPerson = q.amount ? Math.round(q.amount.total / people) : null
    items.push({
      key: 'budget',
      label: 'Budget par personne (hors vols)',
      asked: budgetLabel,
      answer: perPerson !== null && q.amount
        ? `${money(perPerson, q.amount.currency)} par personne pour le véhicule avec chauffeur-guide${max !== null && perPerson > max ? ' : au-dessus de son budget' : ''}`
        : 'montant à valider (rubrique 03)',
      ok: perPerson !== null && (max === null || perPerson <= max),
      manual: false,
    })
  }

  // 6. Offre demandée (promotion ou escapade) : à cocher
  const offer = message.match(OFFER_LINE)?.[2]?.trim()
  if (offer) {
    items.push({ key: 'offre', label: 'Offre demandée', asked: offer, answer: 'appliquée, ou expliquée au client', ok: !!q.checks.offre, manual: true })
  }

  // 7. Son message : relu et ses souhaits pris en compte
  const text = freeText(message)
  if (text) {
    items.push({ key: 'message', label: 'Son message', asked: text.length > 160 ? `${text.slice(0, 157)}…` : text, answer: 'relu, souhaits pris en compte', ok: !!q.checks.message, manual: true })
  }
  return items
}

/** Codes connus (validation des cases envoyées par le formulaire) */
export const CHECK_KEYS = ['interets', 'offre', 'message'] as const
