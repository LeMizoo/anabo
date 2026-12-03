'use client'

import { useEffect } from 'react'

/**
 * Protection légère du contenu : si le SUPER_ADMIN l'a activée, bloque le clic droit
 * et le glisser-déposer des images. Les champs de saisie restent utilisables (copier-coller).
 * Ce n'est pas une protection absolue : elle décourage simplement la copie rapide.
 */
export function RightClickGuard() {
  useEffect(() => {
    let active = true
    const editable = (target: EventTarget | null) =>
      target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable="true"]')
    const onContextMenu = (event: MouseEvent) => {
      if (!editable(event.target)) event.preventDefault()
    }
    const onDragStart = (event: DragEvent) => {
      if (event.target instanceof HTMLImageElement) event.preventDefault()
    }
    fetch('/api/site-protection')
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { disableRightClick?: boolean } | null) => {
        if (!active || !data?.disableRightClick) return
        document.addEventListener('contextmenu', onContextMenu)
        document.addEventListener('dragstart', onDragStart)
      })
      .catch(() => {})
    return () => {
      active = false
      document.removeEventListener('contextmenu', onContextMenu)
      document.removeEventListener('dragstart', onDragStart)
    }
  }, [])
  return null
}
