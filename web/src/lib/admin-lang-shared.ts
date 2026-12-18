/**
 * Langue de l'Admin : français ou anglais (choix mémorisé sur l'appareil, cookie anabo-admin-lang).
 * Utilisable côté serveur et côté client. Les textes sont écrits par paire : tr(lang, 'Texte', 'Text').
 */
export type AdminLang = 'fr' | 'en'
export const ADMIN_LANG_COOKIE = 'anabo-admin-lang'

export const isAdminLang = (value: unknown): value is AdminLang => value === 'fr' || value === 'en'

/** Choisit le texte de la langue de l'Admin. */
export const tr = (lang: AdminLang, fr: string, en: string) => (lang === 'en' ? en : fr)

/** Format de date et de nombre de la langue de l'Admin. */
export const adminIntl = (lang: AdminLang) => (lang === 'en' ? 'en-GB' : 'fr-FR')
