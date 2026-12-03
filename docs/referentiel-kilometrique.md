# Référentiel kilométrique des circuits (provisoire)

Mis à jour le 3 décembre 2026. Ce sont les kilomètres **parcourus par le véhicule**. Ils servent au carburant, aux indemnités et aux retours à vide.

**Comment lire les tableaux**
- **P** : valeur écrite dans le programme du circuit (Sanity).
- **E** : estimation, à confirmer ou à remplacer.
- Les petits trajets locaux (ville, accès à pied, transferts courts) ne sont pas comptés. Le calcul ajoute déjà **200 km par circuit** pour eux.
- Les vols et les traversées en bateau valent 0 km pour le véhicule. Son retour à vide est compté à part (Admin > Prix > Retours à vide).

**Où sont les valeurs utilisées par le site**
- Total de chaque circuit : Sanity, page du circuit en français, champ « Distance totale (km) ».
- Retours à vide : Admin > Prix > Retours à vide.

Pour corriger, il suffit de remplacer la valeur à ces deux endroits. Aucun déploiement n'est nécessaire.

## Totaux enregistrés

| Circuit | Total (km) | Statut |
|---|---:|---|
| Sud et RN7 | 1 175 | P |
| Nature et faune (safari en voiture) | 1 300 | P |
| Lémuriens et circuit vers l'Est | 280 | P |
| Côte Est et lémuriens | 480 | P |
| Ampefy et la campagne | 290 | E |
| Baobab et Tsingy | 1 205 | P + E |
| Train Manakara | 1 340 | P + E |
| Nord et Nosy Be | 2 885 | P + E |
| Birding | 2 170 | P + E |
| Hors-route et baobabs | 2 995 | P + E |

## Détail des valeurs estimées ou corrigées

### Ampefy et la campagne : 290 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 1 | Antananarivo → Ampefy | 125 | E |
| 2–3 | Cascade de la Lily, lac Itasy (trajets courts) | — | forfait 200 km |
| 4 | Geysers d'Analavory, aller-retour (« une vingtaine de km » selon le programme) | 40 | E |
| 5 | Ampefy → Antananarivo | 125 | E |

### Baobab et Tsingy : 1 205 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 1 | Antananarivo → Antsirabe | 170 | P |
| 2 | Antsirabe → Miandrivazo | 220 | P |
| 3–4 | Descente de la Tsiribihina. **Le véhicule** va de Masiakampy à Belo-sur-Tsiribihina par la route : Miandrivazo → Morondava (≈ 280 km), puis Morondava → Belo (≈ 100 km) | 380 | E |
| 5 | Belo-sur-Tsiribihina → Bekopaka | 120 | P |
| 6 | Grands Tsingy, aller-retour depuis Bekopaka | 35 | E |
| 8 | Bekopaka → Kirindy | 160 | P |
| 9 | Kirindy → Morondava | 60 | P |
| 11 | Réserve d'Andranomena, aller-retour | 60 | E |
| 12 | Vol retour (le véhicule rentre à vide) | 0 | |

### Train Manakara : 1 340 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 1 | Antananarivo → Antsirabe | 170 | P |
| 2 | Antsirabe → Fianarantsoa | 240 | P |
| 4 | Les voyageurs prennent le train (163 km de voie ferrée). **Le véhicule** rejoint Manakara par la route, via Ranomafana et Irondro | 260 | E |
| 6 | Manakara → Ranomafana | 200 | P |
| 8 | Ranomafana → Antsirabe | 300 | P |
| 9 | Antsirabe → Antananarivo | 170 | P |

### Nord et Nosy Be : 2 885 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 1 | Antananarivo → Ankarafantsika | 400 | P |
| 4 | Ankarafantsika → Anjohibe (96 km de route et 87 km de piste) | 183 | P |
| 6 | Anjohibe → Majunga | 180 | P |
| 8 | Majunga → Antsohihy | 400 | P |
| 9 | Antsohihy → Ambanja | 190 | P |
| 10 | Ambanja → Daraina : le programme indique « Étape de 320 km » | 320 | P |
| 12 | Daraina → Marojejy | 247 | P |
| 14 | Marojejy → Ambilobe | 354 | P |
| 15 | Ambilobe → Ankarana → Ambilobe : le programme indique 25 km, compté dans les deux sens | 50 | P/E |
| 16 | Ambilobe → Antsiranana | 136 | P |
| 17 | Montagne d'Ambre (Joffreville), aller-retour | 70 | E |
| 18 | Mer d'Émeraude (route jusqu'à Ramena), aller-retour | 50 | E |
| 19 | Les trois baies, aller-retour | 65 | E |
| 20 | Antsiranana → Ankify, puis traversée | 240 | P |
| 21–23 | Nosy Be (véhicule resté à Ankify), puis vol retour | 0 | |

### Birding : 2 170 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 2 | Antananarivo → Ankarafantsika : le texte indique « 400 km, environ 9 h » | 400 | P |
| 5 | Ankarafantsika → Antananarivo | 400 | P |
| 8 | Antananarivo → Andasibe | 140 | P |
| 9 | Parc de Mantadia, aller-retour depuis Andasibe | 40 | E |
| 12 | Andasibe → Antsirabe | 340 | P |
| 13 | Antsirabe → Ranomafana | 240 | P |
| 16 | Ranomafana → Ranohira | 320 | P |
| 18 | Ranohira → Zombitse → Ifaty | 265 | E |
| 20 | Ifaty → Tuléar (embarquement pour Anakao) | 25 | E |
| 22 | Vol retour depuis Tuléar | 0 | |

### Hors-route et baobabs : 2 995 km
| Jour | Trajet | km | |
|---|---|---:|---|
| 1 | Antananarivo → Antsirabe | 170 | E (même étape que les autres circuits) |
| 2 | Antsirabe → Miandrivazo | 220 | P |
| 3–4 | Tsiribihina : véhicule par la route jusqu'à Belo (voir Baobab et Tsingy) | 380 | E |
| 5 | → Bekopaka | 120 | P |
| 6 | Grands Tsingy, aller-retour | 35 | E |
| 8 | Bekopaka → Morondava | 220 | P |
| 9 | Morondava → Belo-sur-Mer | 90 | P |
| 11 | Belo-sur-Mer → Manja | 260 | P |
| 12 | Manja → Andavadoaka | 130 | P |
| 13 | Andavadoaka → Salary (piste) | 60 | E |
| 14 | Salary → Ifaty | 120 | P |
| 15 | Ifaty → Ranohira (Ifaty → Tuléar ≈ 25 km, puis Tuléar → Ranohira ≈ 240 km) | 265 | E |
| 16 | Ranohira (Isalo) : les 220 km écrits ici sont remplacés par l'étape du jour 15 | — | à corriger |
| 17 | Ranohira → Tsaranoro (même trajet que le jour 7 de Sud et RN7) | 230 | E |
| 19 | Tsaranoro → Ambalavao | 60 | E |
| 20 | Ambalavao → Ranomafana (même trajet que le jour 11 de Nature et faune) | 125 | E |
| 21 | Ranomafana | 70 | P |
| 22 | Ranomafana → Ambositra | 200 | P |
| 23 | Ambositra → Antananarivo | 240 | P |

## Retours à vide proposés

Ces valeurs sont des estimations. Elles sont **déjà enregistrées** dans la base (vérifié le 3 décembre 2026). Le script `web/prisma/deploy/data_retours_a_vide_estimations_phpmyadmin.sql` ne remplit que les cases vides : le relancer ne change rien.

| Règle | Départ du retour | km |
|---|---|---:|
| Sud – RN7 (Tuléar, Ifaty, Anakao) | Ifaty → Tuléar → Antananarivo | 950 |
| Morondava | Morondava → Antananarivo | 670 |
| Diego-Suarez (circuit Nord, fin à Nosy Be) | Ankify → Antananarivo (910 si le véhicule est embarqué jusqu'à Nosy Be) | 880 |
| Toamasina (Côte Est, fin à Sainte-Marie) | Mahambo → Toamasina → Antananarivo | 450 |

## Écarts avec les estimations reçues

| Point | Estimation reçue | Valeur retenue | Raison |
|---|---:|---:|---|
| Ambanja → Daraina | 150 | 320 | Le programme indique « Étape de 320 km » |
| Fianarantsoa → Manakara (véhicule) | 165 | 260 | 163 km est la longueur de la voie ferrée ; la route passe par Ranomafana et Irondro |
| Masiakampy → Belo-sur-Tsiribihina | 220 | 380 | Pas de route directe : il faut passer par Morondava |
| Belo-sur-Tsiribihina → Bekopaka | 100 | 120 | Valeur du programme (jour 5) |
| Ankarana | 260 (depuis Diego) | 50 | Le programme part d'Ambilobe, pas de Diego |

## Points de contenu en attente (Hors-route)

1. **Jour 16 « Ranohira »** : il affiche « Étape : 220 km ». Cette étape correspond à la liaison Ifaty → Ranohira, qui devrait figurer au jour 15. La ligne n'a pas encore été déplacée dans le texte. Le total ci-dessus compte cette étape une seule fois, au jour 15.
2. **Jours 19 et 20** : ils ont le même descriptif (« montagne des Caméléons, village local »). Il faut le contenu exact de ces deux journées pour corriger.
