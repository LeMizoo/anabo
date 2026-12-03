-- Distances de retour à vide PROVISOIRES (estimations routières, décembre 2026).
-- Données seulement : aucune modification de structure. À exécuter dans phpMyAdmin (onglet SQL).
-- Ne remplit que les distances encore vides : une valeur déjà saisie dans Admin > Prix > Retours à vide est conservée.
-- Dès que les distances exactes sont connues, corrigez-les directement dans Admin > Prix > Retours à vide.

-- Sud – RN7 : Ifaty → Tuléar (≈ 25 km) → Antananarivo par la RN7 (≈ 925 km)
UPDATE `EmptyReturnRule` SET `returnDistanceKm` = 950, `updatedAt` = NOW(3)
WHERE `label` LIKE 'Sud – RN7%' AND `returnDistanceKm` IS NULL;

-- Morondava → Antananarivo (RN35 puis RN34 et RN7)
UPDATE `EmptyReturnRule` SET `returnDistanceKm` = 670, `updatedAt` = NOW(3)
WHERE `label` LIKE 'Morondava%' AND `returnDistanceKm` IS NULL;

-- Nord : fin du circuit à Nosy Be. Véhicule resté à Ankify → Antananarivo (RN6 puis RN4) ≈ 880 km ;
-- véhicule embarqué jusqu'à Nosy Be : ≈ 30 km de plus sur l'île et jusqu'au bac.
UPDATE `EmptyReturnRule` SET `returnDistanceKm` = 880, `updatedAt` = NOW(3)
WHERE `label` LIKE 'Diego-Suarez%' AND `returnDistanceKm` IS NULL;
UPDATE `EmptyReturnRule` SET `ferryDistanceKm` = 910, `updatedAt` = NOW(3)
WHERE `label` LIKE 'Diego-Suarez%' AND `ferryDistanceKm` IS NULL AND `ferryDays` IS NOT NULL;

-- Côte Est : fin à Sainte-Marie, véhicule laissé à Mahambo → Toamasina (≈ 90 km) → Antananarivo (≈ 355 km)
UPDATE `EmptyReturnRule` SET `returnDistanceKm` = 450, `updatedAt` = NOW(3)
WHERE `label` LIKE 'Toamasina%' AND `returnDistanceKm` IS NULL;

-- Vérification
SELECT `label`, `days`, `returnDistanceKm`, `ferryDays`, `ferryDistanceKm` FROM `EmptyReturnRule` ORDER BY `sortOrder`;
