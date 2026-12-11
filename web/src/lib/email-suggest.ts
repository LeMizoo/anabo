/**
 * Fautes de frappe courantes dans les adresses e-mail (gmial.com, hotmial.fr, gmail.con…).
 * Fonction pure, utilisable dans le formulaire (navigateur) comme sur le serveur.
 */

export const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const COMMON_DOMAINS = [
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.fr', 'yahoo.it', 'yahoo.co.uk', 'ymail.com',
  'hotmail.com', 'hotmail.fr', 'hotmail.it', 'hotmail.co.uk', 'outlook.com', 'outlook.fr', 'outlook.it',
  'live.com', 'live.fr', 'live.it', 'msn.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com',
  'orange.fr', 'wanadoo.fr', 'free.fr', 'sfr.fr', 'laposte.net', 'bbox.fr', 'neuf.fr',
  'gmx.de', 'gmx.net', 'gmx.fr', 'web.de', 't-online.de', 'libero.it', 'virgilio.it', 'alice.it', 'tiscali.it', 'tim.it',
  'protonmail.com', 'proton.me', 'bluewin.ch', 'skynet.be', 'telenet.be',
]

function distance(a: string, b: string) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      // Deux lettres inversées (gmial → gmail) comptent pour une seule faute
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1)
    }
  }
  return dp[a.length][b.length]
}

/** Adresse corrigée proposée (« Vouliez-vous dire … ? »), ou null si rien à proposer. */
export function suggestEmail(email: string): string | null {
  const value = email.trim().toLowerCase()
  const at = value.lastIndexOf('@')
  if (at < 1) return null
  const local = value.slice(0, at)
  const domain = value.slice(at + 1)
  if (!domain || COMMON_DOMAINS.includes(domain)) return null
  let best: string | null = null
  let bestScore = Infinity
  for (const candidate of COMMON_DOMAINS) {
    const score = distance(domain, candidate)
    if (score < bestScore) {
      best = candidate
      bestScore = score
    }
  }
  // Une ou deux fautes seulement (au-delà, c'est sans doute une autre adresse, ex. une entreprise)
  const limit = domain.length <= 8 ? 1 : 2
  return best && bestScore > 0 && bestScore <= limit ? `${local}@${best}` : null
}
