# Livraison — vidéos gérées par Sanity

**Date :** 1 décembre 2026  
**Commit :** `92ffa4e` — `feat: add Sanity-managed video sections` (poussé sur `main`)

## Contenu livré

- Bloc **Vidéo** réutilisable dans les modules de page Sanity.
- Liste globale de vidéos dans **Paramètres du site → Vidéos « À découvrir »**. Les vidéos actives sont affichées sous le carrousel sur les pages de circuit; titres et descriptions acceptent FR, EN et IT.
- Les fichiers locaux RN7 et Valahara existants restent affichés par défaut. Les vidéos ajoutées depuis Sanity s’ajoutent à cette rangée.
- Aucune donnée ni aucun document n’a été modifié directement dans le dataset Sanity.

## Archive web cPanel

- **Archive :** `next-build-sanity-video-block-20261201.tar.gz`
- **Chemin local :** `D:\Vonjy\anabomg\next-build-sanity-video-block-20261201.tar.gz`
- **BUILD_ID attendu :** `EgNWkBYmXHoQ2zTmxWBsR`
- **Taille :** 39 773 196 octets
- **Contenu inclus :** `.next` (hors cache), `public/admin-sw.js`, `public/videos/rn7.mp4` et `public/videos/valahara.mp4`.

L’archive a été vérifiée : son `.next/BUILD_ID` correspond au build local et elle contient les deux fichiers vidéo.

### Déploiement cPanel

Le propriétaire a confirmé l’exécution de la commande de déploiement avec cette archive le 1 décembre 2026. La sortie partagée affiche le BUILD_ID attendu `EgNWkBYmXHoQ2zTmxWBsR`.

## Studio Sanity

Le build local du Studio a réussi. Le Studio n’a pas été publié : le déploiement cPanel met à jour le site web, pas l’interface hébergée par Sanity. Pour rendre les nouveaux champs accessibles dans le Studio, publier depuis la racine du dépôt avec :

```bash
npm run deploy:studio
```

Après publication, les vidéos globales se gèrent dans **Paramètres du site → Vidéos « À découvrir »**. Le bloc **Vidéo** s’ajoute aux modules d’une page.

## Vérifications

- `web`: `npm run type-check` — réussi.
- `web`: `npm run lint` — réussi; avertissement `<img>` préexistant dans `CustomQuoteForm.tsx`.
- `web`: `npm run build` — réussi, les 37 pages statiques ont été générées. Deux requêtes Sanity ont temporairement expiré pendant la génération, sans faire échouer le build.
- `studio`: `npm run build` — réussi; avertissement de compatibilité des versions React déjà installées.
