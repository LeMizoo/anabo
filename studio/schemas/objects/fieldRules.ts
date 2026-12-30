/** Avertissements communs aux blocs : ils préviennent dans Studio, sans jamais bloquer « Publish ». */

const API = { apiVersion: '2024-10-06' }
/** Pages du site qui ne sont pas des documents « Page » de Studio. */
const FIXED_PATHS = ['', 'tour-ideas', 'chauffeur-guide', 'promotions', 'my-way', 'compte', 'devis', 'annulation', 'payment-terms', 'privacy-policy', 'terms', 'disclaimer', 'politique-cookies', 'cookie-preferences', 'gallery']

/** Lien d'un bouton ou d'une carte : prévient si la page n'existe pas sur le site (ex. « /tourideas » au lieu de « /tour-ideas »). */
export const pageLinkRule = (Rule: any) =>
  Rule.custom(async (value: string | undefined, context: any) => {
    const link = value?.trim()
    if (!link || /^(https?:|mailto:|tel:|#)/i.test(link)) return true
    const slug = link.split(/[?#]/)[0].replace(/^\/+|\/+$/g, '').replace(/^(fr|en|it)(\/|$)/, '')
    if (FIXED_PATHS.includes(slug)) return true
    const found = await context.getClient(API).fetch('count(*[_type == "page" && slug.current == $slug])', { slug })
    return found > 0 ? true : `Aucune page « /${slug} » sur le site : ce lien mènerait à une page introuvable. Exemple : /tour-ideas`
  }).warning()

/** Texte alternatif : prévient quand une photo n'en a pas (lecteurs d'écran et Google Images). */
export const altRule = (Rule: any) =>
  Rule.custom((value: string | undefined, context: any) =>
    !context.parent?.asset || value?.trim() ? true : 'Décris la photo en une phrase courte (Google Images et personnes malvoyantes).',
  ).warning()
