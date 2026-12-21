import { useTranslations } from 'next-intl'
import { RoadLoader } from '@/components/ui/RoadLoader'

/** Affiché instantanément pendant le chargement d'une page du site (l'en-tête reste visible).
 *  Hauteur d'un écran : le pied de page reste hors de vue, sans décalage à l'arrivée du contenu. */
export default function Loading() {
  const t = useTranslations('common')
  return <RoadLoader label={t('pageLoading')} className="min-h-[100svh]" />
}
