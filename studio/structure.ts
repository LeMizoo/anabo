import type { StructureResolver } from 'sanity/structure'
import { ModificationsNonPubliees } from './components/ModificationsNonPubliees'
import { PagesAAligner } from './components/PagesAAligner'
import {
  CogIcon,
  CommentIcon,
  DocumentsIcon,
  EditIcon,
  EarthGlobeIcon,
  HomeIcon,
  ImagesIcon,
  PinIcon,
  RocketIcon,
  SunIcon,
  TagIcon,
  TextIcon,
  UserIcon,
  DocumentTextIcon,
  TranslateIcon,
  SyncIcon,
} from '@sanity/icons'

/**
 * Menu de Studio rangé par usage (21/12/2026). Les listes sont de simples filtres : aucun effet sur le site.
 * Paramètres du site et Textes des circuits s'ouvrent directement (un seul document chacun).
 */
export const SINGLETONS = { siteSettings: '1cf9094f-5e48-42d8-83c7-e94336d75355', circuitTexts: 'circuitTexts', driverProfile: 'driverProfile', siteTexts: 'siteTexts' } as const

const LANGS = [
  { id: 'fr', title: 'Français' },
  { id: 'en', title: 'English' },
  { id: 'it', title: 'Italiano' },
]

export const structure: StructureResolver = (S) => {
  const pagesByLanguage = (id: string, title: string, filter: string, icon: typeof HomeIcon) =>
    S.listItem()
      .id(id)
      .title(title)
      .icon(icon)
      .child(
        S.list()
          .id(`${id}-langs`)
          .title(title)
          .items(
            LANGS.map((lang) =>
              S.listItem()
                .id(`${id}-${lang.id}`)
                .title(lang.title)
                .icon(icon)
                .child(
                  S.documentList()
                    .id(`${id}-${lang.id}-list`)
                    .title(`${title} · ${lang.title}`)
                    .schemaType('page')
                    .filter(`_type == "page" && language == $lang && ${filter}`)
                    .params({ lang: lang.id })
                    .defaultOrdering([{ field: 'title', direction: 'asc' }]),
                ),
            ),
          ),
      )

  return S.list()
    .title('Contenu')
    .items([
      // Tous les brouillons, tous types confondus, avec ce qui change par rapport au site
      S.listItem()
        .id('modifications-non-publiees')
        .title('Modifications non publiées')
        .icon(EditIcon)
        .child(S.component(ModificationsNonPubliees).id('modifications-non-publiees-vue').title('Modifications non publiées')),
      S.divider(),
      S.listItem()
        .id('site-settings')
        .title('Paramètres du site')
        .icon(CogIcon)
        .child(S.document().schemaType('siteSettings').documentId(SINGLETONS.siteSettings).title('Paramètres du site')),
      S.listItem()
        .id('siteTexts')
        .title('Textes du site (boutons, formulaires, menus…)')
        .icon(TranslateIcon)
        .child(S.document().schemaType('siteTexts').documentId(SINGLETONS.siteTexts).title('Textes du site')),
      S.divider(),
      pagesByLanguage('home', 'Accueil', 'pageType == "home"', HomeIcon),
      pagesByLanguage('circuit-pages', 'Pages des circuits', 'pageType in ["circuit", "custom-trip"]', EarthGlobeIcon),
      pagesByLanguage('other-pages', 'Autres pages (Madagascar, À propos, Contact…)', '!(pageType in ["home", "circuit", "custom-trip"])', DocumentsIcon),
      S.listItem()
        .id('all-pages')
        .title('Toutes les pages')
        .icon(DocumentsIcon)
        .child(S.documentTypeList('page').title('Toutes les pages')),
      // Même vue que « Pages à aligner » de l'Admin : modifications faites dans une langue et pas dans les autres
      S.listItem()
        .id('pages-a-aligner')
        .title('Pages à aligner (FR, EN, IT)')
        .icon(SyncIcon)
        .child(S.component(PagesAAligner).id('pages-a-aligner-vue').title('Pages à aligner')),
      S.divider(),
      S.listItem()
        .id('circuits-data')
        .title('Circuits : saisons, parcs, escapades, lieux')
        .icon(SunIcon)
        .child(
          S.list()
            .id('circuits-data-list')
            .title('Circuits')
            .items([
              S.documentTypeListItem('circuitInfo').title('Fiches circuit (saison, groupe, parcs)').icon(SunIcon),
              S.documentTypeListItem('mnpPark').title('Parcs MNP').icon(PinIcon),
              S.documentTypeListItem('shortEscape').title('Escapades (Short escapes)').icon(RocketIcon),
              S.documentTypeListItem('place').title('Lieux à découvrir').icon(ImagesIcon),
              S.listItem()
                .id('circuit-texts')
                .title('Textes des circuits')
                .icon(TextIcon)
                .child(S.document().schemaType('circuitTexts').documentId(SINGLETONS.circuitTexts).title('Textes des circuits')),
            ]),
        ),
      S.listItem()
        .id('driverProfile')
        .title('Profil du chauffeur-guide')
        .icon(UserIcon)
        .child(S.document().schemaType('driverProfile').documentId(SINGLETONS.driverProfile).title('Profil du chauffeur-guide')),
      S.listItem()
        .id('legalPages')
        .title('Pages juridiques (annulation, paiement, CGU…)')
        .icon(DocumentTextIcon)
        .child(
          S.list()
            .title('Pages juridiques')
            .items(
              LANGS.map((lang) =>
                S.listItem()
                  .id(`legal-${lang.id}`)
                  .title(lang.title)
                  .icon(EarthGlobeIcon)
                  .child(
                    S.documentTypeList('legalPage')
                      .title(`Pages juridiques · ${lang.title}`)
                      .filter('_type == "legalPage" && language == $lang')
                      .params({ lang: lang.id })
                      .defaultOrdering([{ field: 'key', direction: 'asc' }]),
                  ),
              ),
            ),
        ),
      S.divider(),
      S.documentTypeListItem('testimonial').title('Avis clients').icon(CommentIcon),
      S.documentTypeListItem('promotion').title('Promotions (masquées si les offres sont désactivées)').icon(TagIcon),
    ])
}
