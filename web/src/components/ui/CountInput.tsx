'use client'

import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { useCopy } from '@/lib/use-copy'
import { fill } from '@/lib/copy'

type Props = {
  id: string
  name?: string
  label: string
  value: number
  min: number
  max?: number
  onChangeAction: (value: number) => void
}

/**
 * Nombre avec boutons − et + (voyageurs, véhicules), facile au pouce sur téléphone.
 * Le champ peut rester vide pendant la saisie : effacer « 2 » puis taper « 4 » donne 4, et non 14.
 * La valeur est ramenée entre min et max à la sortie du champ.
 */
export function CountInput({ id, name, label, value, min, max = 99, onChangeAction }: Props) {
  const tx = useCopy('contactFormExtra')
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])
  const clamp = (n: number) => Math.max(min, Math.min(max, n))
  const step = (delta: number) => {
    const next = clamp(value + delta)
    setText(String(next))
    onChangeAction(next)
  }
  const button = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#13302A]/20 bg-white text-[#13302A] transition hover:border-accent hover:text-accent disabled:opacity-35 disabled:hover:border-[#13302A]/20 disabled:hover:text-[#13302A]'
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => step(-1)} disabled={value <= min} aria-label={fill(tx.countLess, { label })} className={button}>
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 2)
          setText(digits)
          const n = parseInt(digits, 10)
          if (Number.isFinite(n) && n >= min && n <= max) onChangeAction(n)
        }}
        onBlur={() => {
          const n = parseInt(text, 10)
          const next = Number.isFinite(n) ? clamp(n) : value
          setText(String(next))
          if (next !== value) onChangeAction(next)
        }}
        className="h-11 w-16 min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-2 text-center text-sm font-semibold text-gray-800 transition focus:border-[#13302A] focus:outline-none focus:ring-2 focus:ring-[#13302A]/15 sm:max-w-24"
      />
      <button type="button" onClick={() => step(1)} disabled={value >= max} aria-label={fill(tx.countMore, { label })} className={button}>
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
