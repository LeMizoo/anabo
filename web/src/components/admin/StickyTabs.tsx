'use client'

import { useEffect, useRef } from 'react'

/**
 * Onglets de l'Admin figés en haut pendant le défilement, sous la barre du haut (56 + 40 px sur téléphone, 44 px sur ordinateur).
 * Toujours sur une seule ligne : elle défile de côté si la place manque, et l'onglet ouvert y reste visible.
 * second : deuxième rangée, figée sous les onglets de la section (ex. Témoignages : À valider · Publiés).
 */
export function StickyTabs({ label, activeKey, second = false, className = '', children }: { label: string; activeKey: string; second?: boolean; className?: string; children: React.ReactNode }) {
  const row = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = row.current
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!list || !active) return
    // Défilement de côté seulement : la page ne bouge pas
    const center = () => { list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2 }
    center()
    // Un compteur ou un point « nouveauté » affiché après coup élargit la rangée : l'onglet ouvert est recalé
    const observer = new ResizeObserver(center)
    for (const tab of [list, ...list.children]) observer.observe(tab)
    return () => observer.disconnect()
  }, [activeKey])

  // Écran très bas (téléphone couché) : la deuxième rangée n'est pas figée, pour laisser voir le contenu
  const place = second ? 'z-20 sticky top-[9.5rem] short:static md:top-[6.25rem]' : 'z-30 sticky top-24 short:top-14 md:top-11'

  return (
    <nav aria-label={label} className={`${place} -mx-4 border-b border-gray-200 bg-cream-light/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8 print:hidden ${className}`}>
      <div ref={row} className="relative mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0">
        {children}
      </div>
    </nav>
  )
}
