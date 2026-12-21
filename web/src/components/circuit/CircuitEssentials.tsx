import { PriceBreakdown } from '@/components/pages/PriceBreakdown'
import Image from 'next/image'
import Link from 'next/link'
import { Check, ExternalLink, Star, Trees, X } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { circuitFromPrice } from '@/lib/promo-pricing'
import { formatAmount } from '@/lib/payment-settings'
import { getReviewStats } from '@/lib/review-stats'
import { QuoteRow } from '@/components/ui/QuoteRow'
import { circuitParks } from '@/lib/mnp-parks'
import { getCatalog } from '@/lib/content'

/*
 * Fiche claire d'un circuit : prix « à partir de », ce qui est inclus et ce qui ne l'est pas,
 * note des voyageurs et lien vers le profil du chauffeur-guide.
 * Les inclusions reprennent les Conditions de paiement (« Ce que comprend le montant ») : ne rien ajouter sans source.
 */
const COPY = {
  fr: {
    eyebrow: 'L’essentiel du circuit',
    price: 'Prix',
    from: 'À partir de',
    fromDetail: (days: number, vehicle: string, capacity: number) => `pour ${days} jours · ${vehicle}, jusqu’à ${capacity} personnes`,
    perVehicle: 'Prix pour le véhicule avec son chauffeur-guide, pas par personne. Le montant exact selon vos dates, le véhicule et la saison s’affiche dans la demande de devis.',
    fuelLater: 'Le carburant est ajouté dans votre devis.',
    onRequest: 'Le montant est calculé dans la demande de devis, selon vos dates, le véhicule et la saison.',
    included: 'Inclus',
    includedItems: ['Véhicule et chauffeur-guide privés, pour toute la durée du voyage', 'Indemnité du chauffeur-guide', 'Carburant (distance du circuit, plus 200 km pour les visites)', 'Retour à vide du véhicule si le voyage se termine loin d’Antananarivo', 'Itinéraire adapté à votre façon de voyager'],
    notIncluded: 'Non inclus',
    notIncludedItems: ['Entrées des parcs et droits de visite', 'Hébergements, repas et autres prestations, sauf s’ils figurent dans votre devis'],
    reviews: (avg: string, count: number) => `${avg}/5 · ${count} avis de voyageurs`,
    readReviews: 'Lire les avis',
    guide: 'Votre chauffeur-guide',
    guideText: 'Vonjy, chauffeur-guide malgache certifié depuis 2007',
    guideLink: 'Voir mon profil',
    cta: 'Demander un devis',
    terms: 'Détail du montant',
    parks: 'Parcs nationaux du circuit',
    parksNote: 'Chiffres et pages officielles de Madagascar National Parks, qui gère ces parcs.',
    lemurs: (n: number) => `${n} espèce${n > 1 ? 's' : ''} de lémuriens`,
    birds: (n: number) => `${n} espèces d’oiseaux`,
    unesco: 'Patrimoine mondial UNESCO',
    opensNew: '(nouvel onglet)',
  },
  en: {
    eyebrow: 'Tour at a glance',
    price: 'Price',
    from: 'From',
    fromDetail: (days: number, vehicle: string, capacity: number) => `for ${days} days · ${vehicle}, up to ${capacity} people`,
    perVehicle: 'Price for the vehicle with its driver-guide, not per person. The exact amount for your dates, vehicle and season is shown in the quote request.',
    fuelLater: 'Fuel is added in your quote.',
    onRequest: 'The amount is calculated in the quote request, according to your dates, the vehicle and the season.',
    included: 'Included',
    includedItems: ['Private vehicle and driver-guide for the whole trip', 'Driver-guide’s allowance', 'Fuel (tour distance, plus 200 km for visits)', 'Empty return of the vehicle if the trip ends far from Antananarivo', 'Itinerary adapted to the way you travel'],
    notIncluded: 'Not included',
    notIncludedItems: ['Park entrance and visit fees', 'Accommodation, meals and other services, unless they appear in your quote'],
    reviews: (avg: string, count: number) => `${avg}/5 · ${count} traveller reviews`,
    readReviews: 'Read the reviews',
    guide: 'Your driver-guide',
    guideText: 'Vonjy, certified Malagasy driver-guide since 2007',
    guideLink: 'See my profile',
    cta: 'Request a quote',
    terms: 'What the amount includes',
    parks: 'National parks on this tour',
    parksNote: 'Figures and official pages from Madagascar National Parks, which manages these parks.',
    lemurs: (n: number) => `${n} lemur species`,
    birds: (n: number) => `${n} bird species`,
    unesco: 'UNESCO World Heritage',
    opensNew: '(new tab)',
  },
  it: {
    eyebrow: 'Il circuito in breve',
    price: 'Prezzo',
    from: 'A partire da',
    fromDetail: (days: number, vehicle: string, capacity: number) => `per ${days} giorni · ${vehicle}, fino a ${capacity} persone`,
    perVehicle: 'Prezzo per il veicolo con il suo autista-guida, non a persona. L’importo esatto per le vostre date, il veicolo e la stagione è indicato nella richiesta di preventivo.',
    fuelLater: 'Il carburante viene aggiunto nel vostro preventivo.',
    onRequest: 'L’importo viene calcolato nella richiesta di preventivo, secondo le vostre date, il veicolo e la stagione.',
    included: 'Incluso',
    includedItems: ['Veicolo e autista-guida privati per tutta la durata del viaggio', 'Indennità dell’autista-guida', 'Carburante (distanza del circuito, più 200 km per le visite)', 'Rientro a vuoto del veicolo se il viaggio termina lontano da Antananarivo', 'Itinerario adattato al vostro modo di viaggiare'],
    notIncluded: 'Non incluso',
    notIncludedItems: ['Ingressi ai parchi e alle visite', 'Alloggi, pasti e altri servizi, salvo se figurano nel vostro preventivo'],
    reviews: (avg: string, count: number) => `${avg}/5 · ${count} recensioni di viaggiatori`,
    readReviews: 'Leggi le recensioni',
    guide: 'Il vostro autista-guida',
    guideText: 'Vonjy, autista-guida malgascio certificato dal 2007',
    guideLink: 'Scoprite il mio profilo',
    cta: 'Richiedete un preventivo',
    terms: 'Cosa comprende l’importo',
    parks: 'Parchi nazionali del circuito',
    parksNote: 'Dati e pagine ufficiali di Madagascar National Parks, che gestisce questi parchi.',
    lemurs: (n: number) => `${n} specie di lemuri`,
    birds: (n: number) => `${n} specie di uccelli`,
    unesco: 'Patrimonio mondiale UNESCO',
    opensNew: '(nuova scheda)',
  },
}

const intlLocale = (locale: Locale) => (locale === 'en' ? 'en-GB' : locale === 'it' ? 'it-IT' : 'fr-FR')

export async function CircuitEssentials({ slug, locale, reviewsAnchor }: { slug: string; locale: Locale; reviewsAnchor?: string }) {
  const t = COPY[locale]
  const [price, stats, catalog] = await Promise.all([circuitFromPrice(slug), getReviewStats({ circuitSlug: slug }), getCatalog()])
  const parks = circuitParks(catalog, slug)
  const quoteHref = `/${locale}/contact?circuit=${encodeURIComponent(slug)}`

  return (
    <section aria-labelledby="circuit-essentials-title" className="container-custom pt-8">
      <div className="overflow-hidden rounded-[2rem] border border-ink/10 bg-white shadow-[0_24px_50px_-40px_rgba(19,48,42,0.55)]">
        <h2 id="circuit-essentials-title" className="border-b border-ink/10 px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-ink/60 md:px-8">
          {t.eyebrow}
        </h2>
        <div className="grid divide-y divide-ink/10 lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {/* Prix */}
          <div className="p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.price}</p>
            {price ? (
              <>
                <p className="mt-2 text-ink">
                  <span className="text-sm">{t.from} </span>
                  <span className="text-3xl font-semibold tracking-tight">{formatAmount(price.total, price.currency, intlLocale(locale))}</span>
                </p>
                <p className="mt-1 text-sm text-ink/75">{t.fromDetail(price.days, price.vehicleName, price.capacity)}</p>
                <p className="mt-3 text-[0.8rem] leading-5 text-ink/60">
                  {t.perVehicle}
                  {!price.fuelIncluded && <> {t.fuelLater}</>}
                </p>
                <PriceBreakdown breakdown={price.breakdown} locale={locale} className="mt-3" />
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-ink/75">{t.onRequest}</p>
            )}
            <QuoteRow locale={locale} className="mt-5">
              <Link href={quoteHref} className="btn-accent min-w-0 flex-1 sm:flex-initial">
                {t.cta}
              </Link>
            </QuoteRow>
          </div>
          {/* Inclus */}
          <div className="p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.included}</p>
            <ul className="mt-3 space-y-2.5">
              {t.includedItems.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-5 text-ink">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          {/* Non inclus + confiance */}
          <div className="flex flex-col p-6 md:p-8">
            <p className="text-sm font-semibold text-ink/70">{t.notIncluded}</p>
            <ul className="mt-3 space-y-2.5">
              {t.notIncludedItems.map((item) => (
                <li key={item} className="flex gap-2.5 text-sm leading-5 text-ink">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-ink/40" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href={`/${locale}/payment-terms`} className="mt-3 text-[0.8rem] font-medium text-ink/60 underline underline-offset-4 hover:text-ink">
              {t.terms}
            </Link>
            <div className="mt-auto space-y-4 pt-6">
              {stats && (
                <a href={reviewsAnchor ? `#${reviewsAnchor}` : undefined} className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="flex" aria-hidden="true">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star key={i} className={`h-4 w-4 ${i < Math.round(stats.average) ? 'fill-[#E9B949] text-[#E9B949]' : 'text-ink/20'}`} />
                    ))}
                  </span>
                  {t.reviews(stats.average.toLocaleString(intlLocale(locale)), stats.count)}
                </a>
              )}
              <Link href={`/${locale}/chauffeur-guide`} className="group flex items-center gap-3 rounded-2xl border border-ink/10 bg-cream/60 p-3 transition hover:border-accent/40">
                <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-1 ring-ink/10">
                  {/* Recadrage sur le visage de Vonjy (photo en pied devant le Prado) */}
                  <Image src="/sary/vonjy-accueil.jpeg" alt="" fill sizes="160px" className="scale-[3.2] object-cover" style={{ objectPosition: '23% 60%', transformOrigin: '23% 60%' }} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.7rem] font-semibold uppercase tracking-wider text-ink/55">{t.guide}</span>
                  <span className="block text-sm font-medium leading-5 text-ink">{t.guideText}</span>
                  <span className="text-[0.8rem] font-semibold text-accent group-hover:underline">{t.guideLink} →</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
        {parks.length > 0 && (
          <div className="border-t border-ink/10 px-6 py-5 md:px-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink/70">
              <Trees className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              {t.parks}
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {parks.map((park) => (
                <li key={park.url}>
                  <a href={park.url} target="_blank" rel="noopener" className="group flex h-full flex-col rounded-2xl border border-ink/10 bg-cream/60 px-4 py-3 transition hover:border-accent/50">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-ink group-hover:text-accent">
                      {park.name}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
                      <span className="sr-only"> {t.opensNew}</span>
                    </span>
                    <span className="mt-1 text-[0.8rem] leading-5 text-ink/70">
                      {[`${park.areaHa.toLocaleString(intlLocale(locale))} ha`, park.lemurs && t.lemurs(park.lemurs), park.birds && t.birds(park.birds)].filter(Boolean).join(' · ')}
                    </span>
                    {park.unesco && <span className="mt-1.5 self-start rounded-full bg-emerald-700/10 px-2 py-0.5 text-[0.7rem] font-semibold text-emerald-800">{t.unesco}</span>}
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[0.8rem] leading-5 text-ink/60">{t.parksNote}</p>
          </div>
        )}
      </div>
    </section>
  )
}
