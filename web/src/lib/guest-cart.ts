'use client'

/**
 * Panier My Way sans connexion : conservé dans le navigateur (localStorage), propre à cet appareil.
 * Transféré automatiquement sur le compte à la première connexion Google.
 */
export type GuestCartItem = { circuitSlug: string; circuitTitle: string }

const KEY = 'anabo-myway-guest'
export const GUEST_CART_EVENT = 'myway-guest-change'
const SLUG = /^[a-z0-9-]{1,191}$/

export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is GuestCartItem => !!item && typeof item.circuitSlug === 'string' && SLUG.test(item.circuitSlug))
      .map((item) => ({ circuitSlug: item.circuitSlug, circuitTitle: String(item.circuitTitle || item.circuitSlug).slice(0, 191) }))
      .slice(0, 20)
  } catch {
    return []
  }
}

function write(items: GuestCartItem[]) {
  try {
    if (items.length) window.localStorage.setItem(KEY, JSON.stringify(items))
    else window.localStorage.removeItem(KEY)
  } catch {
    // Stockage indisponible (navigation privée stricte) : le panier reste vide.
  }
  window.dispatchEvent(new Event(GUEST_CART_EVENT))
}

export function addToGuestCart(item: GuestCartItem) {
  const items = readGuestCart()
  if (!items.some((existing) => existing.circuitSlug === item.circuitSlug)) write([...items, item])
}

export function removeFromGuestCart(slug: string) {
  write(readGuestCart().filter((item) => item.circuitSlug !== slug))
}

export function clearGuestCart() {
  write([])
}
