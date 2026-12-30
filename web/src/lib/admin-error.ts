/**
 * Message destiné à l'utilisateur de l'Admin (« Le mot de passe actuel est incorrect. »).
 * En ligne, Next.js remplace le message de toute erreur d'une action serveur par un texte technique en anglais ;
 * seul le champ « digest » arrive au navigateur. Le message y est donc recopié, et relu par adminErrorText().
 * Les autres erreurs (base de données, code) restent masquées.
 */
const PREFIX = 'MSG;'

export class AdminError extends Error {
  digest: string
  constructor(message: string) {
    super(message)
    this.name = 'AdminError'
    this.digest = PREFIX + message
  }
}

/** Message prévu pour l'utilisateur, ou null si l'erreur est technique. */
export function adminErrorMessage(error: unknown): string | null {
  const digest = error && typeof error === 'object' && 'digest' in error ? String((error as { digest?: unknown }).digest ?? '') : ''
  return digest.startsWith(PREFIX) ? digest.slice(PREFIX.length) : null
}

/** Texte à afficher dans un formulaire : le message prévu, sinon la phrase de secours en français. */
export const adminErrorText = (error: unknown, fallback: string) => adminErrorMessage(error) ?? fallback
