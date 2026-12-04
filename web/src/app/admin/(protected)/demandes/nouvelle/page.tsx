import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { getCurrentAdmin, isStaff } from '@/lib/admin-access'
import { prisma } from '@/lib/prisma'
import { sanityClient } from '@/lib/sanity'
import { circuitsQuery } from '@/lib/queries'
import { ManualQuoteForm } from '@/components/admin/ManualQuoteForm'

export const dynamic = 'force-dynamic'

/** Nouveau dossier pour un client arrivé par WhatsApp, téléphone, e-mail, rencontre ou recommandation. */
export default async function NouveauDossierPage() {
  const admin = await getCurrentAdmin()
  if (!admin) redirect('/admin/login')
  if (!isStaff(admin.role)) redirect('/admin/planning')

  const [circuits, vehicles] = await Promise.all([
    sanityClient
      .fetch<{ slug: string; title: string }[]>(circuitsQuery, { locale: 'fr' })
      .then((rows) => rows.filter((row) => row.slug && row.title))
      .catch(() => []),
    prisma.vehicleType.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { code: true, name: true } }).catch(() => []),
  ])

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/admin/demandes" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Demandes de devis
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">Nouveau dossier</h1>
        <p className="mt-1 text-sm text-gray-500">
          Pour un client qui vous a contacté hors du site (WhatsApp, téléphone, e-mail, rencontre, recommandation). Le dossier rejoint les demandes de devis ;
          aucun e-mail n’est envoyé au client à la création.
        </p>
      </div>
      <ManualQuoteForm circuits={circuits} vehicles={vehicles} />
    </div>
  )
}
