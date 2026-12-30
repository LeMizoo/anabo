'use client'

import Link from 'next/link'
import { ArrowRight, ClipboardList } from 'lucide-react'
import { FILE_SECTIONS, formHref, type AdminForm } from '@/lib/admin-forms'
import { pick } from '@/lib/admin-tasks'
import { tr, type AdminLang } from '@/lib/admin-lang-shared'
import { noBreak } from '@/lib/typography'

/** Sur la fiche d'une demande : ouvre la rubrique du formulaire (DossierTabs suit l'ancre), puis le bloc replié qui le contient. */
function goToForm(form: AdminForm) {
  const block = form.anchor ? document.getElementById(form.anchor) : null
  let fold = form.field ? block?.querySelector(form.field)?.closest('details') : null
  while (fold && block?.contains(fold)) {
    fold.open = true
    fold = fold.parentElement?.closest('details')
  }
  // Même ancre qu'avant : le navigateur ne signale rien, on demande quand même à y retourner
  if (window.location.hash === `#${form.anchor}`) window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/**
 * Mode d'emploi d'un formulaire, replié : où le trouver, quoi écrire dans chaque champ, ce qui se passe ensuite, ce qui est refusé.
 * `here` : le formulaire est sur la page ouverte (Guide de la page) ; `open` : déplié d'office ; `group` : un seul ouvert à la fois.
 */
export function AdminFormHelp({ form, lang, here = false, open = false, group }: { form: AdminForm; lang: AdminLang; here?: boolean; open?: boolean; group?: string }) {
  const say = (pair: [string, string]) => noBreak(pick(lang, pair))
  const action = 'mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-800 hover:bg-gray-50'
  const label = <>{tr(lang, 'Aller au formulaire', 'Go to the form')}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></>
  return (
    <details name={group} open={open} className="group/form min-w-0 rounded-lg border border-gray-200 bg-white text-gray-900 md:open:col-span-2">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-[13px] font-semibold [&::-webkit-details-marker]:hidden">
        <ClipboardList className="h-4 w-4 shrink-0 text-gray-500" aria-hidden="true" />
        <span className="min-w-0 flex-1">{say(form.title)}</span>
        {here && form.section && form.section !== '00' && (
          <span className="shrink-0 rounded bg-gray-100 px-1.5 text-xs font-semibold tabular-nums text-gray-600" title={pick(lang, FILE_SECTIONS[form.section])}>{form.section}</span>
        )}
        <span aria-hidden="true" className="text-gray-500 transition group-open/form:rotate-180">▾</span>
      </summary>
      <div className="border-t border-gray-200 px-3 pb-3 pt-2 text-[13px] leading-relaxed text-gray-700">
        <p>
          <strong className="font-semibold text-gray-900">{tr(lang, 'Où :', 'Where:')}</strong>{' '}
          {form.section && form.section !== '00' ? <>{tr(lang, 'rubrique', 'section')} {pick(lang, FILE_SECTIONS[form.section])}. </> : null}
          {say(form.where)}
        </p>
        {/* Dans le guide de la page, le formulaire ouvert prend toute la largeur : champs sur deux colonnes */}
        <dl className={`mt-2 grid gap-x-8 ${here ? 'md:grid-cols-2' : ''}`}>
          {form.fields.map((field) => (
            <div key={field.label[0]} className="border-t border-gray-100 py-1.5">
              <dt className="font-semibold text-gray-900">
                {say(field.label)}
                {field.required && (
                  <span className="ml-1.5 whitespace-nowrap rounded bg-amber-100 px-1.5 py-px align-middle text-[11px] font-semibold text-amber-900">
                    {field.required === true ? tr(lang, 'obligatoire', 'required') : noBreak(`${tr(lang, 'obligatoire :', 'required:')} ${pick(lang, field.required)}`)}
                  </span>
                )}
              </dt>
              <dd>{say(field.text)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-1.5"><strong className="font-semibold text-gray-900">{tr(lang, 'Ensuite :', 'Then:')}</strong> {say(form.after)}</p>
        {form.refused && <p className="mt-1.5"><strong className="font-semibold text-gray-900">{tr(lang, 'Refusé :', 'Refused:')}</strong> {say(form.refused)}</p>}
        {/* Sur sa propre page, un formulaire sans ancre est déjà sous les yeux : pas de lien */}
        {!here
          ? <Link href={formHref(form)} className={action}>{label}</Link>
          : form.href && form.anchor
            ? <Link href={form.href} className={action}>{label}</Link>
            : form.anchor && <a href={`#${form.anchor}`} onClick={() => goToForm(form)} className={action}>{label}</a>}
      </div>
    </details>
  )
}
