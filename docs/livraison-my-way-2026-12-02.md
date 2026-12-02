# Livraison — espace client My Way

**Date :** 2 décembre 2026  
**État :** déployé en production le 2 décembre 2026 avec l’archive `next-build-anabo-language-selector-20261202.tar.gz` (BUILD_ID `7Emd7vjQ8MhmvvFyBzKNe`), qui inclut aussi l’estimation carburant, la présentation de Vonjy, le slogan et le sélecteur de langue. Migrations 0013 et 0014 appliquées (vérifiées en production). Connexion Google activée le 2 décembre 2026 (projet `roadtrip-anabomg`, application publiée, identifiants OAuth renseignés sur le serveur) ; redirection vers Google vérifiée sans erreur.

## Contenu livré

- Connexion Google pour les clients avec adresse e-mail vérifiée; les rôles du personnel restent séparés.
- Panier My Way persistant entre appareils, avec sélection de plusieurs circuits.
- Espace de suivi des demandes associées à l’adresse Google : statut, circuit, dates, voyageurs, proposition et paiements. Les notes internes ne sont pas exposées.
- Interface disponible en français, anglais et italien.
- Messagerie avec l’équipe, pièces jointes téléchargeables et témoignages soumis par les clients ne sont pas inclus dans cette version.

## Archive web cPanel

- **Archive :** `next-build-my-way-20261202.tar.gz`
- **Chemin local :** `D:\Vonjy\anabomg\next-build-my-way-20261202.tar.gz`
- **BUILD_ID :** `gxthsWmHjZCSZM0egusXM`
- **Taille :** 39 855 990 octets
- **Contenu :** `.next` (hors cache), `public/admin-sw.js`, `public/videos/rn7.mp4` et `public/videos/valahara.mp4`.

L’archive a été listée et vérifiée; elle contient le BUILD_ID attendu et les deux vidéos.
Cette archive est antérieure aux changements locaux de présentation de Vonjy, de slogan et d’estimation carburant. Elle ne contient pas ces changements et ne doit pas servir à les déployer.

## Prérequis avant le déploiement

1. Sauvegarder la base puis exécuter `web/prisma/deploy/0013_customer_accounts_my_way_phpmyadmin.sql` dans phpMyAdmin. Le script crée les tables du compte client et du panier; il ne modifie pas les demandes existantes.
2. Configurer `AUTH_GOOGLE_CLIENT_ID` et `AUTH_GOOGLE_CLIENT_SECRET` dans l’environnement de production. L’URI de rappel autorisée à enregistrer dans Google Cloud Console est `https://roadtrip.anabo.mg/api/auth/callback/google`.
3. Envoyer l’archive dans `~/roadtrip.anabo.mg/`, puis déployer avec la commande habituelle :

```bash
cd ~/roadtrip.anabo.mg
rm -rf .next.old && mv .next .next.old
tar -xzf next-build-my-way-20261202.tar.gz
cat .next/BUILD_ID
: > stderr.log && touch tmp/restart.txt && sleep 15 && tail -n 20 stderr.log
```

Mise à jour du 2 décembre : les scripts 0013 et 0014 ont été exécutés et les identifiants OAuth Google sont configurés sur le serveur.

La migration 0014 (paramètres carburant) n’est pas incluse dans l’archive `next-build-my-way-20261202.tar.gz`, mais elle l’est dans l’archive déployée (`next-build-anabo-language-selector-20261202.tar.gz`) et elle est appliquée en production.

## Vérifications

- `web`: `npm run build` — réussi, pages générées et types vérifiés.
- Avertissement non bloquant préexistant : `<img>` dans `src/components/pages/CustomQuoteForm.tsx`.
- Archive gzip : intégrité vérifiée et fichiers requis présents.
- Revérification du 2 décembre (version complète, avant commit) : type-check et lint sans erreur ; tests navigateur — prix 13/13, contact 30/30, Nosy Be 15/15, sur mesure 3/3, circuits 30/30 et 7/7, diaporama 8/8, animations 3/3 ; pages My Way et compte en FR/EN/IT (200) ; API du panier refusée sans session (401) ; aucun débordement de 320 à 1366 px.
