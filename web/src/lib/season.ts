// Saisons de Madagascar : saison sèche d'avril à octobre (haute saison), saison des pluies de novembre à mars.

/** Mois de 1 à 12 : vrai pour la saison sèche (avril à octobre). */
export function isDryMonth(month: number) {
  return month >= 4 && month <= 10
}

/** Couleurs des deux saisons (pastilles du Header, repères dans les circuits et l'Admin). */
export const SEASON_COLORS = { DRY: 'rgb(210 84 15)', RAINY: 'rgb(15 127 115)' } as const

// Couleur de saison du site public (pastilles sous les drapeaux du Header).
export const SEASON_STORAGE_KEY = 'anabo-season'

/** Script exécuté avant l'affichage : applique la saison choisie sans clignotement. */
export const seasonInitScript = `try{var s=localStorage.getItem('${SEASON_STORAGE_KEY}');if(s==='pluies')document.documentElement.dataset.season=s}catch(e){}`
