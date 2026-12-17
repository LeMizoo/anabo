'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { useConsent } from '@/lib/consent'

type Phase = 'noel' | 'nouvel-an'
type Lang = 'fr' | 'en' | 'it'

/**
 * Vœux de fin d'année (site public) : carte décorée affichée une fois par visiteur et par période,
 * selon la date à Madagascar : « Joyeuses fêtes » du 10 au 25 décembre, « Bonne année » du 26 décembre au 7 janvier.
 * Aperçu à tout moment : ?fetes=noel ou ?fetes=nouvel-an dans l'adresse.
 */
function currentPhase(now = new Date()): { phase: Phase; year: number } | null {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Indian/Antananarivo', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const month = get('month')
  const day = get('day')
  const year = get('year')
  if (month === 12 && day >= 10 && day <= 25) return { phase: 'noel', year: year + 1 }
  if (month === 12 && day >= 26) return { phase: 'nouvel-an', year: year + 1 }
  if (month === 1 && day <= 7) return { phase: 'nouvel-an', year }
  return null
}

const TEXT: Record<Lang, Record<Phase, { malagasy: string; title: (y: number) => string; body: (y: number) => string }> & { thanks: string; ideas: string; close: string; sign: string }> = {
  fr: {
    noel: {
      malagasy: 'Arahaba tratry ny Noely !',
      title: () => 'Joyeuses fêtes de fin d’année',
      body: () => 'Mon équipe et moi vous souhaitons un très joyeux Noël, entouré de ceux que vous aimez, et une belle fin d’année. Merci pour votre confiance, et à bientôt sur les routes de Madagascar !',
    },
    'nouvel-an': {
      malagasy: 'Arahaba tratry ny Taona Vaovao !',
      title: (y) => `Bonne année ${y} !`,
      body: (y) => `Mon équipe et moi vous souhaitons une très belle année ${y} : la santé, la joie et de beaux voyages. Au plaisir de vous faire découvrir Madagascar !`,
    },
    thanks: 'Merci, à vous aussi !',
    ideas: 'Imaginer mon voyage',
    close: 'Fermer les vœux',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
  en: {
    noel: {
      malagasy: 'Arahaba tratry ny Noely!',
      title: () => 'Happy holidays',
      body: () => 'My team and I wish you a very merry Christmas, surrounded by the people you love, and a wonderful end of the year. Thank you for your trust, and see you soon on the roads of Madagascar!',
    },
    'nouvel-an': {
      malagasy: 'Arahaba tratry ny Taona Vaovao!',
      title: (y) => `Happy New Year ${y}!`,
      body: (y) => `My team and I wish you a wonderful ${y}: good health, joy and beautiful journeys. We look forward to showing you Madagascar!`,
    },
    thanks: 'Thank you, same to you!',
    ideas: 'Imagine my trip',
    close: 'Close the greetings',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
  it: {
    noel: {
      malagasy: 'Arahaba tratry ny Noely!',
      title: () => 'Buone feste di fine anno',
      body: () => 'Io e il mio team vi auguriamo un felicissimo Natale, circondati dalle persone che amate, e una bella fine d’anno. Grazie per la vostra fiducia, e a presto sulle strade del Madagascar!',
    },
    'nouvel-an': {
      malagasy: 'Arahaba tratry ny Taona Vaovao!',
      title: (y) => `Buon anno ${y}!`,
      body: (y) => `Io e il mio team vi auguriamo uno splendido ${y}: salute, gioia e bei viaggi. Non vediamo l’ora di farvi scoprire il Madagascar!`,
    },
    thanks: 'Grazie, anche a voi!',
    ideas: 'Immaginate il vostro viaggio',
    close: 'Chiudi gli auguri',
    sign: 'Vonjy, ANABO Roadtrip Madagascar',
  },
}

// Couleurs des ampoules de la guirlande (charte : orange, or, vert, bleu océan)
const BULBS = ['#D2540F', '#E9B949', '#2F8F5B', '#166EB4', '#E9B949', '#D2540F', '#2F8F5B', '#166EB4', '#E9B949', '#D2540F', '#2F8F5B']

export function FestiveGreeting({ locale }: { locale: string }) {
  const lang: Lang = locale === 'en' || locale === 'it' ? locale : 'fr'
  const { ready, consent } = useConsent()
  const [state, setState] = useState<{ phase: Phase; year: number } | null>(null)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  const storageKey = state ? `anabo-fetes:${state.phase}-${state.year}` : ''

  useEffect(() => {
    // Attendre le choix des cookies (le bandeau passe avant les vœux)
    if (!ready || consent === null) return
    const preview = new URLSearchParams(window.location.search).get('fetes')
    const forced = preview === 'noel' || preview === 'nouvel-an'
    const found = forced ? { phase: preview as Phase, year: currentPhase()?.year ?? new Date().getFullYear() + 1 } : currentPhase()
    if (!found) return
    try {
      if (!forced && localStorage.getItem(`anabo-fetes:${found.phase}-${found.year}`)) return
    } catch {
      // Stockage indisponible : les vœux s'affichent quand même
    }
    setState(found)
    const timer = window.setTimeout(() => setOpen(true), forced ? 300 : 2500)
    return () => window.clearTimeout(timer)
  }, [ready, consent])

  const close = useCallback(() => {
    setOpen(false)
    try {
      if (storageKey) localStorage.setItem(storageKey, '1')
    } catch {
      // Sans stockage : les vœux pourront revenir à la prochaine visite
    }
  }, [storageKey])

  useEffect(() => {
    if (!open) return
    button.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open || !state) return null
  const t = TEXT[lang]
  const p = t[state.phase]

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-ink/40 p-4 backdrop-blur-[2px] sm:items-center print:hidden" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="festive-title"
        onClick={(event) => event.stopPropagation()}
        className="festive-card relative w-full max-w-md overflow-hidden rounded-[2rem] bg-[#13302A] px-7 pb-7 pt-16 text-center text-white shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] ring-1 ring-[#E9B949]/40"
      >
        {/* Guirlande lumineuse */}
        <svg aria-hidden="true" viewBox="0 0 440 70" className="absolute inset-x-0 top-0 h-16 w-full" preserveAspectRatio="none">
          <path d="M-10 8 Q 55 52 110 22 T 220 22 T 330 22 T 450 8" fill="none" stroke="#E9B949" strokeOpacity="0.55" strokeWidth="1.5" />
        </svg>
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16">
          {BULBS.map((color, i) => {
            const x = 4 + i * 9.2
            const y = 22 + Math.sin((i / (BULBS.length - 1)) * Math.PI * 4) * -9 + (i === 0 || i === BULBS.length - 1 ? -10 : 0)
            return (
              <span
                key={i}
                className="festive-bulb absolute h-3 w-2.5 rounded-b-full rounded-t-[40%]"
                style={{ left: `${x}%`, top: `${Math.max(4, y)}px`, backgroundColor: color, boxShadow: `0 0 10px 2px ${color}`, animationDelay: `${(i % 4) * 0.45}s` }}
              />
            )
          })}
        </div>
        {/* Étoiles scintillantes */}
        {[
          { l: '8%', t: '38%', s: 10, d: '0s' },
          { l: '88%', t: '30%', s: 14, d: '0.8s' },
          { l: '14%', t: '78%', s: 12, d: '1.4s' },
          { l: '84%', t: '72%', s: 9, d: '0.4s' },
          { l: '50%', t: '92%', s: 8, d: '1.1s' },
        ].map((star, i) => (
          <svg key={i} aria-hidden="true" viewBox="0 0 24 24" className="festive-star absolute text-[#E9B949]" style={{ left: star.l, top: star.t, width: star.s, height: star.s, animationDelay: star.d }}>
            <path fill="currentColor" d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
          </svg>
        ))}

        <button type="button" onClick={close} aria-label={t.close} className="absolute right-3 top-14 rounded-full p-1.5 text-white/60 transition hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div aria-hidden="true" className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E9B949]/15 text-4xl ring-1 ring-[#E9B949]/40">
          {state.phase === 'noel' ? '🎄' : '🎆'}
        </div>
        <p className="font-accent text-lg italic text-[#E9B949]">{p.malagasy}</p>
        <h2 id="festive-title" className="mt-2 font-caflisch text-4xl font-normal leading-tight text-white">{p.title(state.year)}</h2>
        <p className="mt-4 text-[0.95rem] leading-7 text-white/85">{p.body(state.year)}</p>
        <p className="mt-4 text-sm font-medium text-[#E9B949]">{t.sign}</p>

        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <button ref={button} type="button" onClick={close} className="w-full rounded-full bg-[#E9B949] px-6 py-3 text-sm font-semibold text-[#13302A] transition hover:bg-[#f0c75f] sm:w-auto">
            {t.thanks}
          </button>
          <Link href={`/${lang}/tour-ideas`} onClick={close} className="text-sm font-semibold text-white/85 underline underline-offset-4 hover:text-white">
            {t.ideas}
          </Link>
        </div>
      </div>
    </div>
  )
}
