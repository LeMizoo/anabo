// Saisons de Madagascar : saison sèche d'avril à octobre (haute saison), saison des pluies de novembre à mars.

/** Mois de 1 à 12 : vrai pour la saison sèche (avril à octobre). */
export function isDryMonth(month: number) {
  return month >= 4 && month <= 10
}

/** Couleurs des deux saisons : orange (saison sèche), bleu océan (saison des pluies, la plus chaude) — (pastilles du Header, repères dans les circuits et l'Admin). */
export const SEASON_COLORS = { DRY: 'rgb(186 74 12)', RAINY: 'rgb(22 110 180)' } as const

// Couleur de saison du site public (pastilles sous les drapeaux du Header).
export const SEASON_STORAGE_KEY = 'anabo-season'

/**
 * Saison en cours à Madagascar (heure d'Antananarivo) et sa « période » (ex. pluies-2026 pour novembre 2026 à mars 2027).
 * Les saisons sont celles de Madagascar : les mêmes pour tous les visiteurs, quel que soit leur pays.
 */
export function currentSeason(now = new Date()): { id: 'seche' | 'pluies'; period: string } {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Indian/Antananarivo', year: 'numeric', month: 'numeric' }).formatToParts(now)
  const month = Number(parts.find((p) => p.type === 'month')?.value)
  const year = Number(parts.find((p) => p.type === 'year')?.value)
  const id = isDryMonth(month) ? 'seche' : 'pluies'
  return { id, period: `${id}-${id === 'pluies' && month <= 3 ? year - 1 : year}` }
}

/**
 * Script exécuté avant l'affichage, sans clignotement : la couleur suit la saison en cours à Madagascar.
 * Un choix fait par le visiteur (« saison:période ») vaut jusqu'au changement de saison, puis l'automatique reprend.
 */
export const seasonInitScript = `try{var f=new Intl.DateTimeFormat('en',{timeZone:'Indian/Antananarivo',year:'numeric',month:'numeric'}).formatToParts(new Date()),m=0,y=0;for(var i=0;i<f.length;i++){if(f[i].type==='month')m=+f[i].value;if(f[i].type==='year')y=+f[i].value}var a=m>=4&&m<=10?'seche':'pluies',p=a+'-'+(a==='pluies'&&m<=3?y-1:y),s=a;try{var v=(localStorage.getItem('${SEASON_STORAGE_KEY}')||'').split(':');if(v[1]===p&&(v[0]==='seche'||v[0]==='pluies'))s=v[0]}catch(e){}if(s==='pluies')document.documentElement.dataset.season=s}catch(e){}`
