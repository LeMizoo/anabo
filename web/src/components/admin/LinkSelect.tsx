'use client'

import { useRouter } from 'next/navigation'

/**
 * Liste déroulante de navigation (mobile) : remplace une rangée de boutons-liens.
 * Chaque option porte l'URL à ouvrir.
 */
export function LinkSelect({
  label,
  options,
  className = '',
}: {
  label: string
  options: { label: string; href: string; active?: boolean }[]
  className?: string
}) {
  const router = useRouter()
  const current = options.find((o) => o.active)?.href ?? options[0]?.href ?? ''
  return (
    <label className={`block text-xs font-medium text-gray-600 ${className}`}>
      {label}
      <select
        value={current}
        onChange={(e) => router.push(e.target.value)}
        className="mt-1 w-full cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-900 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      >
        {options.map((o) => (
          <option key={o.href + o.label} value={o.href}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
