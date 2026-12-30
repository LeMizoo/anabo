import { defineField, defineType } from 'sanity'

/**
 * Fiche d'un circuit : ce qui ne change pas selon la langue de la page (repère de saison, groupe, « Bientôt », parcs MNP).
 * Une seule fiche par circuit, reliée aux pages FR / EN / IT par leur adresse (slug).
 */
export default defineType({
  name: 'circuitInfo',
  title: 'Fiche circuit (saison, groupe, parcs)',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      type: 'string',
      title: 'Nom du circuit',
      description: 'Pour s’y retrouver dans Studio (le titre affiché vient de la page du circuit).',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      type: 'string',
      title: 'Adresse du circuit',
      description: 'La même que l’adresse (slug) des pages FR / EN / IT du circuit, ex. « sud-et-rn7 ».',
      validation: (Rule) => Rule.required().regex(/^[a-z0-9-]+$/, { name: 'adresse' }),
    }),
    defineField({
      name: 'group',
      type: 'string',
      title: 'Groupe sur Idées de circuits et sur l’accueil',
      options: {
        list: [
          { title: 'Classic tours', value: 'classic' },
          { title: 'Beyond the classic', value: 'beyond' },
        ],
        layout: 'radio',
      },
      initialValue: 'beyond',
    }),
    defineField({
      name: 'order',
      type: 'number',
      title: 'Ordre dans le groupe',
      description: '1 = en premier. Pour Classic tours, c’est aussi l’ordre du slider de l’accueil.',
    }),
    defineField({
      name: 'comingSoon',
      type: 'boolean',
      title: 'Bientôt',
      description: 'Programme en préparation : pastille « Bientôt », pas de distance dans les devis. Décocher quand le circuit est prêt.',
      initialValue: false,
    }),
    defineField({
      name: 'season',
      type: 'object',
      title: 'Quand partir',
      description: 'Tous les circuits se font toute l’année : donner la période idéale et un atout de la saison verte.',
      fields: [
        {
          name: 'marks',
          type: 'string',
          title: 'Repère de couleur',
          options: {
            list: [
              { title: 'Toute l’année (les deux saisons)', value: 'YEAR' },
              { title: 'Toute l’année, idéal en saison sèche', value: 'YEAR_DRY' },
              { title: 'Saison sèche', value: 'DRY' },
              { title: 'Saison verte', value: 'RAINY' },
            ],
            layout: 'radio',
          },
          initialValue: 'YEAR',
        },
        { name: 'label', type: 'localizedString', title: 'Période idéale (pastille)' },
        { name: 'why', type: 'localizedText', title: 'Note climat (pourquoi)' },
      ],
    }),
    defineField({
      name: 'vehicles',
      type: 'array',
      title: 'Véhicules adaptés',
      description:
        'Véhicules qui conviennent aux routes de ce circuit : conseillés dans la demande de devis, sans jamais être imposés (le client reste libre de choisir). Tout décoché = tous conviennent, aucun conseil. Valeurs = codes des véhicules dans l’Admin (Parc et chauffeurs).',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Toyota Prado – 4x4, 4 places (4x4)', value: '4x4' },
          { title: 'Hyundai Grand Starex – minivan, 7 places (minivan)', value: 'minivan' },
          { title: 'Hyundai County – van, 14 places (van)', value: 'van' },
        ],
        layout: 'grid',
      },
    }),
    defineField({
      name: 'interests',
      type: 'array',
      title: 'Envies',
      description:
        'Envies auxquelles ce circuit répond : elles servent au bouton « Trouve-moi un circuit » de la demande de devis. Tout décoché = réglage d’origine, tiré des textes du circuit.',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Nature et parcs', value: 'nature' },
          { title: 'Lémuriens et faune', value: 'faune' },
          { title: 'Plages et îles', value: 'plages' },
          { title: 'Culture et rencontres avec les habitants', value: 'culture' },
          { title: 'Photographie', value: 'photo' },
          { title: 'Randonnée et aventure', value: 'randonnee' },
          { title: 'Détente', value: 'detente' },
        ],
        layout: 'grid',
      },
    }),
    defineField({
      name: 'parks',
      type: 'array',
      title: 'Parcs MNP visités',
      description: 'Seulement les parcs cités dans les textes du circuit comme étape ou visite.',
      of: [{ type: 'reference', to: [{ type: 'mnpPark' }] }],
    }),
  ],
  orderings: [{ title: 'Groupe puis ordre', name: 'groupOrder', by: [{ field: 'group', direction: 'asc' }, { field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'name', slug: 'slug', group: 'group', soon: 'comingSoon', interests: 'interests' },
    prepare: ({ title, slug, group, soon, interests }) => ({
      title,
      subtitle: [group === 'classic' ? 'Classic tours' : 'Beyond the classic', soon ? 'Bientôt' : null, interests && Object.keys(interests).length ? null : 'Envies à cocher', slug].filter(Boolean).join(' · '),
    }),
  },
})
