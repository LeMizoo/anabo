/** Thème de l'Admin : clair, sombre ou automatique (selon le réglage de l'appareil). Mémorisé sur l'appareil. */
export const ADMIN_THEME_KEY = 'anabo-admin-theme'
export type AdminTheme = 'clair' | 'sombre' | 'auto'

/** Script placé dans le <head> de l'Admin : applique le thème avant l'affichage (pas de flash blanc). */
export const adminThemeInitScript = `try{var t=localStorage.getItem('${ADMIN_THEME_KEY}')||'clair',d=t==='sombre'||(t==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-admin-theme',d?'dark':'light')}catch(e){}`

export function applyAdminTheme(theme: AdminTheme) {
  const dark = theme === 'sombre' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.setAttribute('data-admin-theme', dark ? 'dark' : 'light')
}
