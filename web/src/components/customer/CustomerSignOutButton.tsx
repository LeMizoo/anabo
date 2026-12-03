'use client'

import { signOut } from 'next-auth/react'
import { LogOut } from 'lucide-react'

export function CustomerSignOutButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => void signOut({ callbackUrl: window.location.pathname })}
      className="inline-flex items-center gap-2 rounded-lg border border-ink/15 px-4 py-2 text-sm font-medium text-ink/75 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  )
}
