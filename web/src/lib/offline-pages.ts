/** Efface de l’appareil les pages de l’Admin gardées pour la lecture hors ligne (à la déconnexion). */
export async function clearAdminOfflinePages() {
  try {
    if ('caches' in window) await Promise.all([caches.delete('anabo-admin-pages'), caches.delete('anabo-admin-assets')])
    const reg = await navigator.serviceWorker?.getRegistration('/admin/')
    reg?.active?.postMessage({ type: 'anabo-clear-pages' })
  } catch {
    // Le service worker efface aussi tout en arrivant sur la page de connexion.
  }
}
