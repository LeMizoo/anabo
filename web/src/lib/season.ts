// Couleur de saison du site public (pastilles sous les drapeaux du Header).
export const SEASON_STORAGE_KEY = 'anabo-season'

/** Script exécuté avant l'affichage : applique la saison choisie sans clignotement. */
export const seasonInitScript = `try{var s=localStorage.getItem('${SEASON_STORAGE_KEY}');if(s==='flamboyant'||s==='rizieres'||s==='jacaranda')document.documentElement.dataset.season=s}catch(e){}`
