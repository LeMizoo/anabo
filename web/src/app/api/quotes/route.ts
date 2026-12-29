import { randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { sendQuoteEmails } from '@/lib/email'
import { emailDomainAccepts } from '@/lib/email-check'
import { suggestEmail } from '@/lib/email-suggest'
import { madagascarToday } from '@/lib/quote-expiry'
import { sendPushToAdmins } from '@/lib/push'
import { rateLimitHit, trustedClientIp } from '@/lib/rate-limit'
import {
  calculateTripVehiclePrice,
  type VehicleEstimateSnapshot,
} from '@/lib/trip-pricing'
import { circuitDurationRange, seasonOf, type DurationRow } from '@/lib/duration-range'
import { BUDGET_CODES, INTEREST_CODES, tripPreferencesNote } from '@/lib/trip-preferences'

export const runtime = 'nodejs'

// Chaque demande envoie un e-mail à l'adresse saisie : envois limités par adresse IP et par adresse e-mail.
const RATE_WINDOW_MS = 60 * 60 * 1000
const MAX_PER_IP = 15
const MAX_PER_EMAIL = 5
const TOO_MANY = {
  fr: 'Trop de demandes envoyées en peu de temps. Réessayez dans une heure ou écrivez-nous sur WhatsApp.',
  en: 'Too many requests in a short time. Please try again in an hour or message us on WhatsApp.',
  it: 'Troppe richieste in poco tempo. Riprovate tra un’ora o scriveteci su WhatsApp.',
}

type Lang = 'fr' | 'en' | 'it'
// Messages montrés au voyageur, dans sa langue
const ERRORS = {
  content: {
    fr: 'Le contenu envoyé est invalide.',
    en: 'The information sent is not valid.',
    it: 'I dati inviati non sono validi.',
  },
  fields: {
    fr: 'Veuillez vérifier les champs du formulaire.',
    en: 'Please check the fields in the form.',
    it: 'Controlla i campi del modulo.',
  },
  email: {
    fr: 'Ton adresse e-mail semble incomplète : vérifie-la, c’est là que je t’envoie ton devis.',
    en: 'Your email address looks incomplete: please check it, that is where I send your quote.',
    it: 'Il tuo indirizzo e-mail sembra incompleto: controllalo, è lì che ti invio il preventivo.',
  },
  phone: {
    fr: 'Ton numéro de téléphone semble incomplet : vérifie-le.',
    en: 'Your phone number looks incomplete: please check it.',
    it: 'Il tuo numero di telefono sembra incompleto: controllalo.',
  },
  date: {
    fr: 'Une date du voyage est invalide.',
    en: 'One of the travel dates is not valid.',
    it: 'Una data del viaggio non è valida.',
  },
  pastDate: {
    fr: 'Ta date de départ est déjà passée : choisis une date à venir.',
    en: 'Your departure date has already passed: please choose a later date.',
    it: 'La tua data di partenza è già passata: scegli una data futura.',
  },
  dateOrder: {
    fr: 'La date de retour doit être postérieure ou égale à la date de départ.',
    en: 'The return date must be on or after the departure date.',
    it: 'La data di ritorno deve essere uguale o successiva alla data di partenza.',
  },
  save: {
    fr: 'Impossible d’enregistrer la demande pour le moment.',
    en: 'Your request could not be saved right now. Please try again in a moment.',
    it: 'Al momento non è possibile registrare la richiesta. Riprova tra poco.',
  },
} satisfies Record<string, Record<Lang, string>>

const optionalDate = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date invalide')
  .optional()
  .or(z.literal(''))

const quoteSchema = z.object({
  locale: z.enum(['fr', 'en', 'it']).default('fr'),
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(191),
  phone: z.string().trim().min(3).max(40),
  country: z.string().trim().max(100).optional().or(z.literal('')),
  circuitSlug: z.string().trim().max(191).optional().or(z.literal('')),
  circuitTitle: z.string().trim().max(191).optional().or(z.literal('')),
  regions: z.array(z.string().trim().max(120)).max(20).optional(),
  // Circuits composant le voyage (circuit + extensions, ou circuits combinés en sur mesure).
  circuitSlugs: z.array(z.string().trim().min(1).max(191)).max(20).optional(),
  startDate: optionalDate,
  endDate: optionalDate,
  // « Mes dates ne sont pas encore fixées »
  datesOpen: z.boolean().optional(),
  adults: z.coerce.number().int().min(1).max(99).default(2),
  children: z.coerce.number().int().min(0).max(99).default(0),
  vehicleCode: z.string().trim().max(120).optional().or(z.literal('')),
  vehicleLabel: z.string().trim().max(120).optional().or(z.literal('')),
  consecutiveCircuits: z.coerce.number().int().min(1).max(20).default(1),
  // Nombre de véhicules non limité en pratique : autant de véhicules du même modèle que nécessaire (renforts).
  vehicleCount: z.coerce.number().int().min(1).max(99).default(1),
  // Nord et Nosy Be : véhicule embarqué vers Nosy Be (« ferry ») ou formule standard (« diego »).
  nosyBeOption: z.enum(['ferry', 'diego']).optional(),
  message: z.string().trim().max(5000).optional().or(z.literal('')),
  // Centres d'intérêt et budget (facultatifs), ajoutés au message en français
  interests: z.array(z.enum(INTEREST_CODES)).max(INTEREST_CODES.length).optional(),
  budget: z.enum(BUDGET_CODES).optional(),
  // Type de prestation choisi dans le formulaire (phase 3)
  serviceType: z.enum(['CIRCUIT', 'SUR_MESURE', 'LOCATION_CHAUFFEUR', 'TRANSFERT', 'AUTRE']).optional(),
  // Transfert : lieux de prise en charge et de dépose
  pickupPlace: z.string().trim().max(191).optional().or(z.literal('')),
  dropoffPlace: z.string().trim().max(191).optional().or(z.literal('')),
  // Champ piège anti-spam : invisible pour les humains, rempli par les robots.
  website: z.string().max(500).optional(),
})

function parseDate(value?: string): Date | null {
  if (!value) return null

  const date = new Date(`${value}T00:00:00.000Z`)

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new Error('INVALID_DATE')
  }

  return date
}

export async function POST(request: Request) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: ERRORS.content.fr },
      { status: 400 }
    )
  }

  const asked = (body as { locale?: unknown } | null)?.locale
  const lang: Lang = asked === 'en' || asked === 'it' ? asked : 'fr'
  const result = quoteSchema.safeParse(body)

  if (!result.success) {
    const fields = result.error.flatten().fieldErrors
    const kind = fields.email ? 'email' : fields.phone ? 'phone' : fields.startDate || fields.endDate ? 'date' : 'fields'
    return NextResponse.json(
      {
        error: ERRORS[kind][lang],
        fields,
      },
      { status: 400 }
    )
  }

  const data = result.data

  if (data.website) {
    // Robot détecté : on simule un succès sans rien enregistrer.
    return NextResponse.json(
      { success: true, reference: null, estimate: null },
      { status: 201 },
    )
  }

  const ip = trustedClientIp(request.headers)
  const [byIp, byEmail] = await Promise.all([
    ip ? rateLimitHit(`quote-ip:${ip}`.slice(0, 191), RATE_WINDOW_MS) : 0,
    rateLimitHit(`quote-mail:${data.email.toLowerCase()}`.slice(0, 191), RATE_WINDOW_MS),
  ])
  if (byIp > MAX_PER_IP || byEmail > MAX_PER_EMAIL) {
    return NextResponse.json({ error: TOO_MANY[data.locale] }, { status: 429 })
  }

  // L'adresse doit pouvoir recevoir des e-mails (domaine existant), sinon le client ne recevrait rien.
  if (!(await emailDomainAccepts(data.email))) {
    const suggestion = suggestEmail(data.email)
    const messages = {
      fr: `L’adresse ${data.email} ne peut pas recevoir d’e-mails : vérifiez-la.${suggestion ? ` Vouliez-vous dire ${suggestion} ?` : ''}`,
      en: `The address ${data.email} cannot receive e-mails: please check it.${suggestion ? ` Did you mean ${suggestion}?` : ''}`,
      it: `L’indirizzo ${data.email} non può ricevere e-mail: controllatelo.${suggestion ? ` Intendevi ${suggestion}?` : ''}`,
    }
    return NextResponse.json({ error: messages[data.locale === 'en' || data.locale === 'it' ? data.locale : 'fr'], suggestion }, { status: 400 })
  }

  let startDate: Date | null
  let endDate: Date | null

  try {
    startDate = parseDate(data.startDate)
    endDate = parseDate(data.endDate)
  } catch {
    return NextResponse.json(
      { error: ERRORS.date[lang] },
      { status: 400 }
    )
  }

  // Départ déjà passé : la demande serait classée « Perdu » dès le lendemain. Un jour de marge pour les fuseaux horaires.
  if (startDate && startDate.getTime() < madagascarToday().getTime() - 86_400_000) {
    return NextResponse.json({ error: ERRORS.pastDate[lang] }, { status: 400 })
  }

  if (startDate && endDate && endDate < startDate) {
    return NextResponse.json(
      {
        error: ERRORS.dateOrder[lang],
      },
      { status: 400 }
    )
  }

  // Jours inclus : du 1er au 5 = 5 jours (jour de départ et de retour comptés).
  const rentalDays =
    startDate && endDate
      ? Math.round(
          (endDate.getTime() - startDate.getTime()) / 86_400_000
        ) + 1
      : 0

  // Estimation indicative complète calculée côté serveur (véhicule + chauffeur + retour à vide).
  // Le snapshot détaillé reste côté serveur/admin/e-mail ; seul le total consolidé est exposé.
  let estimateSnapshot: VehicleEstimateSnapshot | null = null
  const circuitSlugs = [...new Set((data.circuitSlugs || []).map((s) => s.toLowerCase()))]
  // Retours à vide et formule Nosy Be : tous les circuits du voyage comptent (règle la plus longue).
  const pricingRegions = [...(data.regions || []), ...circuitSlugs]

  // Sans dates : durée de référence recalculée ici à partir des durées configurées
  // (même calcul que le formulaire), jamais à partir d'une durée envoyée par le navigateur.
  let programmeRange: { min: number; max: number } | null = null
  if (data.vehicleCode && rentalDays === 0 && circuitSlugs.length > 0) {
    try {
      const rows = await prisma.circuitDuration.findMany({
        where: { circuitSlug: { in: circuitSlugs } },
        select: { circuitSlug: true, season: true, roadCondition: true, minDays: true, maxDays: true },
      })
      const range = circuitDurationRange(rows as DurationRow[], circuitSlugs, seasonOf(startDate))
      if (range) programmeRange = { min: range.minDays, max: range.maxDays }
    } catch (error) {
      console.error('[api/quotes] Duration range failed:', error)
    }
  }

  const estimateDays = rentalDays > 0 ? rentalDays : programmeRange?.min ?? 0
  if (data.vehicleCode && estimateDays > 0) {
    try {
      const priceInput = {
        vehicleCode: data.vehicleCode,
        vehicleCount: data.vehicleCount,
        circuitSlug: data.circuitSlug || null,
        circuitSlugs,
        circuitTitle: data.circuitTitle || null,
        regions: pricingRegions.length ? pricingRegions : null,
        nosyBeOption: data.nosyBeOption ?? null,
      }
      const estimate = await calculateTripVehiclePrice({ ...priceInput, days: estimateDays })

      if (estimate) {
        let totalMax: number | undefined
        if (rentalDays === 0 && programmeRange && programmeRange.max > programmeRange.min) {
          totalMax = (await calculateTripVehiclePrice({ ...priceInput, days: programmeRange.max }))?.total
        }
        // Tarif spécial d’une promotion active (recalculé côté serveur, jamais repris du navigateur).
        const { applyPromotionToEstimate } = await import('@/lib/promo-pricing')
        const promotion = await applyPromotionToEstimate(estimate, {
          circuitSlugs: circuitSlugs.length ? circuitSlugs : data.circuitSlug ? [data.circuitSlug] : [],
          startDate: startDate ? startDate.toISOString().slice(0, 10) : null,
        }).catch(() => null)
        estimateSnapshot = {
          version: 3,
          calculatedAt: new Date().toISOString(),
          ...estimate,
          ...(promotion ? { promotion } : {}),
          durationBasis: rentalDays > 0 ? 'dates' : 'programme',
          ...(circuitSlugs.length ? { circuitSlugs } : {}),
          ...(rentalDays === 0 && programmeRange ? { durationRange: programmeRange, totalMax: totalMax ?? estimate.total } : {}),
        }
      }
    } catch (error) {
      console.error('[api/quotes] Estimate calculation failed:', error)
    }
  }

  const publicEstimate = estimateSnapshot
    ? {
        total: estimateSnapshot.total,
        currency: estimateSnapshot.currency,
        indicativeOnly: estimateSnapshot.indicativeOnly,
        days: estimateSnapshot.days,
        durationBasis: estimateSnapshot.durationBasis ?? 'dates',
        durationRange: estimateSnapshot.durationRange ?? null,
        totalMax: estimateSnapshot.totalMax ?? estimateSnapshot.total,
        vehicleName: estimateSnapshot.vehicleName,
        vehicleFerryNotIncluded: !!estimateSnapshot.emptyReturn.vehicleFerryNotIncluded,
        fuelEstimate: estimateSnapshot.fuelEstimate
          ? {
              totalDistanceKm: estimateSnapshot.fuelEstimate.totalDistanceKm,
              estimatedLitres: estimateSnapshot.fuelEstimate.estimatedLitres,
              vehicleCount: estimateSnapshot.fuelEstimate.vehicleCount,
              totalCostMGA: estimateSnapshot.fuelEstimate.totalCostMGA,
              included: !!estimateSnapshot.fuelIncluded,
            }
          : null,
      }
    : null

  // Formule Nosy Be conservée dans la demande, même sans estimation (aucun véhicule choisi).
  const nosyBeNote =
    data.nosyBeOption === 'ferry'
      ? 'Formule Nosy Be : véhicule embarqué vers Nosy Be (bac Ankify ↔ Nosy Be à la charge du client, retour à vide 5 jours).'
      : data.nosyBeOption === 'diego'
        ? 'Formule Nosy Be : sans embarquer le véhicule (retour à vide 3 jours depuis Diego-Suarez).'
        : ''
  const transferNote = data.serviceType === 'TRANSFERT' && (data.pickupPlace || data.dropoffPlace)
    ? `Transfert : ${data.pickupPlace || '?'} → ${data.dropoffPlace || '?'}`
    : ''
  const preferencesNote = tripPreferencesNote(data.interests, data.budget)
  const datesNote = data.datesOpen && !startDate ? 'Dates : pas encore fixées, à choisir avec le client.' : ''
  const fullMessage = [transferNote, datesNote, preferencesNote, data.message || '', nosyBeNote].filter(Boolean).join('\n\n') || null
  // Type de prestation : choix du formulaire, sinon déduit (circuit, sur mesure, location, autre)
  const serviceType = data.serviceType
    ?? (data.circuitSlug === 'sur-mesure' ? 'SUR_MESURE' : data.circuitSlug ? 'CIRCUIT' : data.vehicleCode ? 'LOCATION_CHAUFFEUR' : 'AUTRE')

  const reference =
    `AR-${Date.now().toString(36).toUpperCase()}-` +
    randomBytes(4).toString('hex').toUpperCase()

  try {
    const quote = await prisma.quoteRequest.create({
      data: {
        reference,
        locale: data.locale,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email.toLowerCase(),
        phone: data.phone,
        country: data.country || null,
        circuitSlug: data.circuitSlug || null,
        circuitTitle: data.circuitTitle || null,
        serviceType,
        contactSource: 'SITE',
        startDate,
        endDate,
        adults: data.adults,
        children: data.children,
        message: fullMessage,
        vehicleCode: data.vehicleCode || null,
        vehicleLabel: data.vehicleLabel || null,
        vehicleCount: data.vehicleCount,
        consecutiveCircuits: data.consecutiveCircuits,

        estimateDetails: estimateSnapshot
          ? JSON.stringify(estimateSnapshot)
          : null,
      },
      select: {
        id: true,
        reference: true,
        createdAt: true,
      },
    })

    try {
      await sendQuoteEmails({
        id: quote.id,
        reference: quote.reference,
        locale: data.locale,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        country: data.country || null,
        circuitSlug: data.circuitSlug || null,
        circuitTitle: data.circuitTitle || null,
        startDate,
        endDate,
        adults: data.adults,
        children: data.children,
        message: fullMessage,
        vehicleCode: data.vehicleCode || null,
        vehicleLabel: data.vehicleLabel || null,
        vehicleCount: data.vehicleCount,
        consecutiveCircuits: data.consecutiveCircuits,
        vehicleEstimate: estimateSnapshot,
        createdAt: quote.createdAt,
      })
    } catch (emailErr) {
      console.error(
        '[api/quotes] Email send failed:',
        emailErr
      )
    }

    // Notification push aux administrateurs (sendPushToAdmins n'échoue jamais).
    await sendPushToAdmins({
      title: `Nouvelle demande ${quote.reference}`,
      body: `${data.firstName} ${data.lastName}${data.circuitTitle ? ` — ${data.circuitTitle}` : ''}`,
      url: `/admin/demandes/${quote.id}`,
      tag: `quote-${quote.id}`,
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Votre demande a bien été enregistrée.',
        reference: quote.reference,
        // Horodatage UTC (GMT) : le formulaire l'affiche à l'heure de Madagascar et en GMT.
        createdAt: quote.createdAt.toISOString(),
        estimate: publicEstimate,
      },
      { status: 201 }
    )
  } catch (err) {
    console.error('[api/quotes] Prisma error:', err)

    return NextResponse.json(
      {
        error: ERRORS.save[lang],
      },
      { status: 500 }
    )
  }
}