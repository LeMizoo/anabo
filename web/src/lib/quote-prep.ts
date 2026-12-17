import { getPaymentSettings } from '@/lib/payment-settings'
import { calculateQuoteAmount, type CalculatedAmount } from '@/lib/quote-amount'
import { buildQuoteDraft } from '@/lib/quote-draft'

type PrepQuote = Parameters<typeof calculateQuoteAmount>[0] &
  Parameters<typeof buildQuoteDraft>[0] & {
    quoteTotalAmount: number | null
    quoteCurrency: string | null
    vehicleAmount: number | null
    driverAmount: number | null
    fuelAmount: number | null
    otherAmount: number | null
  }

/** Brouillon du devis : montant validé s'il existe, sinon montant calculé par la plateforme. */
export async function quoteDraftFor(q: PrepQuote, calculated?: CalculatedAmount | null) {
  const settings = await getPaymentSettings()
  const calc = calculated === undefined ? await calculateQuoteAmount(q).catch(() => null) : calculated
  const amount = q.quoteTotalAmount !== null
    ? { total: q.quoteTotalAmount, currency: q.quoteCurrency || 'EUR', vehicle: q.vehicleAmount, driver: q.driverAmount, fuel: q.fuelAmount, other: q.otherAmount, emptyReturnDays: calc?.emptyReturnDays ?? null, fuelKm: calc?.fuelDetail ?? null }
    : calc
      ? { total: calc.total, currency: calc.currency, vehicle: calc.vehicle, driver: calc.driver, fuel: calc.fuel, other: 0, emptyReturnDays: calc.emptyReturnDays, fuelKm: calc.fuelDetail }
      : null
  return buildQuoteDraft(q, amount, settings)
}
