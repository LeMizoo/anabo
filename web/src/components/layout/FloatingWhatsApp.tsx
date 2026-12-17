'use client'

import { useEffect, useState } from 'react'
import { ArrowUp, Mail, MessageCircle, Phone, Plus } from 'lucide-react'

type Props = {
  phone?: string
  /** Numéro d'appel (téléphone de Vonjy) */
  callPhone?: string
  email?: string
  enabled?: boolean
  locale: string
}

const LABELS: Record<string, { whatsapp: string; call: string; mail: string; top: string; group: string; more: string }> = {
  fr: { whatsapp: 'WhatsApp', call: 'Appeler', mail: 'Écrivez-moi', top: 'Haut de page', group: 'Contact rapide', more: 'Autres moyens de contact' },
  en: { whatsapp: 'WhatsApp', call: 'Call', mail: 'Mail me', top: 'Back to top', group: 'Quick contact', more: 'More ways to contact me' },
  it: { whatsapp: 'WhatsApp', call: 'Chiamatemi', mail: 'Scrivetemi', top: 'Tornate su', group: 'Contatto rapido', more: 'Altri modi per contattarmi' },
}

const digitsOf = (value?: string) => (value || '').replace(/\D/g, '')

/**
 * Petits boutons flottants en bas à droite : WhatsApp (principal), appel, e-mail et retour en haut.
 * Le libellé apparaît au survol ; le retour en haut n'apparaît qu'après défilement.
 */
export function FloatingWhatsApp({ phone, callPhone, email, enabled = true, locale }: Props) {
  const [cookieChoiceMade, setCookieChoiceMade] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  // Smartphone : seul WhatsApp est affiché ; « + » déplie appel, e-mail et haut de page (évite de couvrir le contenu)
  const [open, setOpen] = useState(false)
  const l = LABELS[locale] || LABELS.en

  useEffect(() => {
    setCookieChoiceMade(localStorage.getItem('cookie-consent') !== null)
    const onConsent = () => setCookieChoiceMade(true)
    const onScroll = () => setScrolled(window.scrollY > 600)
    onScroll()
    window.addEventListener('cookie-consent-change', onConsent)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('cookie-consent-change', onConsent)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  if (!enabled) return null

  const whatsappDigits = digitsOf(phone || '+261341491454')
  const callDigits = digitsOf(callPhone)
  const hasWhatsApp = whatsappDigits.length >= 7 && whatsappDigits.length <= 15

  const small =
    'group/fab relative flex h-10 w-10 items-center justify-center rounded-full border border-ink/10 bg-cream-light/95 text-ink shadow-[0_10px_25px_-12px_rgba(19,48,42,0.55)] backdrop-blur transition hover:-translate-y-0.5 hover:border-accent hover:bg-accent hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
  const tip =
    'pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-white opacity-0 transition-opacity group-hover/fab:opacity-100 group-focus-visible/fab:opacity-100 md:block'

  return (
    <div
      role="group"
      aria-label={l.group}
      className={`fixed right-4 bottom-5 z-[110] flex flex-col items-center gap-2 transition-opacity sm:right-5 ${cookieChoiceMade ? 'opacity-100' : 'pointer-events-none invisible opacity-0'}`}
    >
      <div className={`${open ? 'flex' : 'hidden'} flex-col items-center gap-2 md:flex`}>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label={l.top}
        tabIndex={scrolled ? 0 : -1}
        aria-hidden={!scrolled}
        className={`${small} ${scrolled ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'}`}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
        <span className={tip}>{l.top}</span>
      </button>
      {email && (
        <a href={`mailto:${email}`} aria-label={l.mail} className={small}>
          <Mail className="h-4 w-4" aria-hidden="true" />
          <span className={tip}>{l.mail}</span>
        </a>
      )}
      {callDigits.length >= 7 && (
        <a href={`tel:+${callDigits}`} aria-label={l.call} className={small}>
          <Phone className="h-4 w-4" aria-hidden="true" />
          <span className={tip}>{l.call}</span>
        </a>
      )}
      </div>
      {(email || callDigits.length >= 7) && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={l.more}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 bg-cream-light/95 text-ink shadow backdrop-blur md:hidden"
        >
          <Plus className={`h-4 w-4 transition ${open ? 'rotate-45' : ''}`} aria-hidden="true" />
        </button>
      )}
      {hasWhatsApp && (
        <a
          href={`https://wa.me/${whatsappDigits}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={l.whatsapp}
          className="group/fab relative flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_28px_-10px_rgba(37,211,102,0.8)] transition hover:-translate-y-0.5 hover:bg-[#1ebe5d] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#25D366]/40"
        >
          <MessageCircle className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
          <span className={tip}>{l.whatsapp}</span>
        </a>
      )}
    </div>
  )
}
