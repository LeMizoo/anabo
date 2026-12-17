import { getPaymentSettings } from '@/lib/payment-settings'
import { calculateQuoteAmount, type CalculatedAmount } from '@/lib/quote-amount'
import { buildQuoteDraft } from '@/lib/quote-draft'
import { loadQuoteProgramme } from '@/lib/quote-programme'

type PrepQuote = Parameters<typeof calculateQuoteAmount>[0] &
  Parameters<typeof buildQuoteDraft>[0] & {
    /** Sert à retrouver le programme personnalisé partagé avec le client */
    id?: string
    quoteTotalAmount: number | null
    quoteCurrency: string | null
    vehicleAmount: number | null
    driverAmount: number | null
    fuelAmount: number | null
    otherAmount: number | null
  }

/**
 * Texte automatique du devis : montant validé s'il existe, sinon montant calculé par la plateforme ;
 * mentionne le programme personnalisé s'il est visible par le client.
 */
export async function quoteDraftFor(q: PrepQuote, calculated?: CalculatedAmount | null) {
  const settings = await getPaymentSettings()
  const calc = calculated === undefined ? await calculateQuoteAmount(q).catch(() => null) : calculated
  const amount = q.quoteTotalAmount !== null
    ? { total: q.quoteTotalAmount, currency: q.quoteCurrency || 'EUR', vehicle: q.vehicleAmount, driver: q.driverAmount, fuel: q.fuelAmount, other: q.otherAmount, emptyReturnDays: calc?.emptyReturnDays ?? null, fuelKm: calc?.fuelDetail ?? null }
    : calc
      ? { total: calc.total, currency: calc.currency, vehicle: calc.vehicle, driver: calc.driver, fuel: calc.fuel, other: 0, emptyReturnDays: calc.emptyReturnDays, fuelKm: calc.fuelDetail }
      : null
  const programme = q.id ? (await loadQuoteProgramme(q.id)).programme : null
  const shared = programme?.sharedWithClient && programme.days.length
    ? { title: programme.title || q.circuitTitle || '…', days: programme.days.length }
    : null
  return buildQuoteDraft(q, amount, settings, shared)
}
