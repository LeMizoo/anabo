-- ANABO Roadtrip — migration 0018 : tarifs promotionnels par véhicule et affichage « Tarif spécial dès … »
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde.
-- Sans risque : ajoute deux colonnes facultatives, aucune donnée existante n'est modifiée.
-- Le site fonctionne aussi avant ce script (tarif spécial calculé avec le pourcentage).

ALTER TABLE `anabomg1_anabo_roadtrip`.`PromotionRate`
  ADD COLUMN IF NOT EXISTS `specialRates` TEXT NULL,
  ADD COLUMN IF NOT EXISTS `showSpecialPrice` BOOLEAN NOT NULL DEFAULT false;

SELECT `promotionId`, `percent`, `active`, `specialRates`, `showSpecialPrice` FROM `anabomg1_anabo_roadtrip`.`PromotionRate`;
