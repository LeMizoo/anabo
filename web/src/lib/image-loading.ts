/**
 * Photos lentes à charger : tant qu'une photo n'est pas arrivée, le petit Prado roule à sa place
 * (fond CSS `/loader-4x4.svg`, voir globals.css). Ce script, placé dans le <head>, marque chaque image
 * dès qu'elle est chargée (ou en erreur) pour retirer ce fond, y compris pour les photos en `object-contain`.
 * Il pose aussi html[data-imgfade] : les photos passent alors du flou au net à l'arrivée (sans JavaScript, rien n'est masqué).
 */
export const imageLoadingScript = `document.documentElement.setAttribute('data-imgfade','');document.addEventListener('load',function(e){var t=e.target;if(t&&t.tagName==='IMG')t.setAttribute('data-loaded','')},true);document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG')t.setAttribute('data-loaded','')},true)`
