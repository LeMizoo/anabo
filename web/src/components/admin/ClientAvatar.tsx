/** Couleur de la pastille selon le statut de la demande (mêmes teintes que les badges de statut). */
const STATUS_TONE: Record<string, string> = {
  NOUVEAU: 'bg-blue-100 text-blue-800',
  CONTACTE: 'bg-yellow-100 text-yellow-800',
  DEVIS_ENVOYE: 'bg-purple-100 text-purple-800',
  CONFIRME: 'bg-green-100 text-green-800',
  PERDU: 'bg-red-100 text-red-700',
}

export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] || '?').slice(0, 2)
  return letters.toUpperCase()
}

/** Pastille ronde avec les initiales du client (« SB » pour Sofia Bianchi). */
export function ClientAvatar({ name, status, size = 'md' }: { name: string; status?: string; size?: 'sm' | 'md' }) {
  const tone = (status && STATUS_TONE[status]) || 'bg-slate-100 text-slate-700'
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-wide ${tone} ${size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-xs'}`}
    >
      {initialsOf(name)}
    </span>
  )
}
