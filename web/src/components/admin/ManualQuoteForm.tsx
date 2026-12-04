'use client'

import { useFormState, useFormStatus } from 'react-dom'
import { FolderPlus } from 'lucide-react'
import { CONTACT_SOURCES, CONTACT_SOURCE_LABELS, SERVICE_TYPES, SERVICE_TYPE_LABELS } from '@/lib/commercial'
import { createManualQuoteAction, type CrmState } from '@/lib/crm-actions'

function Submit() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60">
      <FolderPlus className="h-4 w-4" aria-hidden="true" />
      {pending ? 'Création…' : 'Créer le dossier'}
    </button>
  )
}

/** Dossier saisi par l'équipe pour un client arrivé hors du site (aucun e-mail envoyé). */
export function ManualQuoteForm({ circuits, vehicles }: { circuits: { slug: string; title: string }[]; vehicles: { code: string; name: string }[] }) {
  const [state, action] = useFormState<CrmState, FormData>(createManualQuoteAction, { error: null })
  const input = 'mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20'
  const label = 'block text-sm font-medium text-gray-700'
  const card = 'rounded-xl border border-gray-200 bg-white p-6 shadow-sm'
  return (
    <form action={action} className="space-y-6">
      <section className={card} aria-labelledby="mq-origin">
        <h2 id="mq-origin" className="mb-4 text-lg font-semibold">Origine du contact</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Canal *
            <select name="contactSource" defaultValue="WHATSAPP" required className={input}>
              {CONTACT_SOURCES.filter((value) => value !== 'SITE').map((value) => <option key={value} value={value}>{CONTACT_SOURCE_LABELS[value]}</option>)}
            </select>
          </label>
          <label className={label}>
            Date du premier contact <span className="font-normal text-gray-500">(vide = maintenant)</span>
            <input type="datetime-local" name="firstContactAt" className={input} />
          </label>
          <label className={`${label} sm:col-span-2`}>
            Précision (facultatif)
            <input name="sourceDetail" maxLength={191} placeholder="Ex. recommandé par M. Rakoto, rencontré à l’aéroport…" className={input} />
          </label>
        </div>
      </section>

      <section className={card} aria-labelledby="mq-client">
        <h2 id="mq-client" className="mb-4 text-lg font-semibold">Client</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Prénom *<input name="firstName" required maxLength={100} className={input} /></label>
          <label className={label}>Nom *<input name="lastName" required maxLength={100} className={input} /></label>
          <label className={label}>Téléphone / WhatsApp<input name="phone" type="tel" maxLength={40} placeholder="+33 6 12 34 56 78" className={input} /></label>
          <label className={label}>E-mail<input name="email" type="email" maxLength={191} className={input} /></label>
          <label className={label}>Pays<input name="country" maxLength={100} className={input} /></label>
          <label className={label}>
            Langue du client
            <select name="locale" defaultValue="fr" className={input}>
              <option value="fr">Français</option>
              <option value="en">English</option>
              <option value="it">Italiano</option>
            </select>
          </label>
        </div>
        <p className="mt-3 text-xs text-gray-500">Téléphone ou e-mail obligatoire. Sans e-mail, le client ne reçoit pas les e-mails automatiques : partagez-lui son lien de devis par WhatsApp.</p>
      </section>

      <section className={card} aria-labelledby="mq-trip">
        <h2 id="mq-trip" className="mb-4 text-lg font-semibold">Voyage</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>
            Type de prestation
            <select name="serviceType" defaultValue="CIRCUIT" className={input}>
              {SERVICE_TYPES.map((value) => <option key={value} value={value}>{SERVICE_TYPE_LABELS[value].fr}</option>)}
            </select>
          </label>
          <label className={label}>
            Circuit
            <select name="circuit" defaultValue="" className={input}>
              <option value="">— Aucun / à définir —</option>
              {circuits.map((c) => <option key={c.slug} value={`${c.slug}|${c.title}`}>{c.title}</option>)}
            </select>
          </label>
          <label className={label}>Date de début<input type="date" name="startDate" className={input} /></label>
          <label className={label}>Date de fin<input type="date" name="endDate" className={input} /></label>
          <label className={label}>Adultes<input type="number" name="adults" min={1} max={50} defaultValue={2} className={input} /></label>
          <label className={label}>Enfants<input type="number" name="children" min={0} max={50} defaultValue={0} className={input} /></label>
          <label className={`${label} sm:col-span-2`}>
            Véhicule
            <select name="vehicleCode" defaultValue="" className={input}>
              <option value="">— À définir —</option>
              {vehicles.map((v) => <option key={v.code} value={v.code}>{v.name}</option>)}
            </select>
          </label>
          <label className={`${label} sm:col-span-2`}>
            Demande du client / premier échange
            <textarea name="message" rows={4} maxLength={4000} placeholder="Ce que le client a demandé ; ce texte devient aussi le premier échange du journal." className={input} />
          </label>
        </div>
      </section>

      <section className={card} aria-labelledby="mq-status">
        <h2 id="mq-status" className="mb-3 text-lg font-semibold">Statut de départ</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-700">
          <label className="inline-flex items-center gap-2"><input type="radio" name="status" value="CONTACTE" defaultChecked className="accent-accent" /> Client contacté (nous avons déjà échangé)</label>
          <label className="inline-flex items-center gap-2"><input type="radio" name="status" value="NOUVEAU" className="accent-accent" /> Nouveau (à rappeler)</label>
        </div>
        <p className="mt-3 text-xs text-gray-500">Ensuite, le dossier suit le parcours habituel : devis, envoi, acceptation, acompte.</p>
      </section>

      {state.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{state.error}</p>}
      <Submit />
    </form>
  )
}
