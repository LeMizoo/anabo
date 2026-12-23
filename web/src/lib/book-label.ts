/** Libellé du bouton de réservation (« Réserver mon voyage » / « Book my trip » / « Prenota il mio viaggio »), saisi dans Sanity ou les textes du site. */
export const isBookLabel = (label?: string | null) => !!label && /réserver mon voyage|book my trip|prenota il mio viaggio/i.test(label)

/** Destination de tous les boutons « Réserver mon voyage » : la page Sur mesure. La case prix, elle, ouvre la demande de devis. */
export const BOOK_PATH = '/sur-mesure'
