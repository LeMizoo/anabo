'use client'

import { signOut } from 'next-auth/react'

export function CustomerSignOutButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => void signOut({ callbackUrl: window.location.pathname })}
      className="rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink/75 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {label}
    </button>
  )
}
