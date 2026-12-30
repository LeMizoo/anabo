/**
 * À mettre en `ref` sur un formulaire (action={…}) : React le vide à la fin de l'envoi, même quand la réponse est un refus.
 * Tant qu'un message d'erreur (role="alert") est affiché dans le formulaire, la saisie est gardée : on corrige, sans tout retaper.
 * Écouteur du navigateur et non `onReset` : React ne transmet pas les événements pendant qu'il met la page à jour.
 */
export const keepOnRefusal = (form: HTMLFormElement | null) => {
  form?.addEventListener('reset', (event) => {
    if (form.querySelector('[role="alert"]')) event.preventDefault()
  })
}
