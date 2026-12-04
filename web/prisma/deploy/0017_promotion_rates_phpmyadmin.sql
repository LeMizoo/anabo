-- ANABO Roadtrip — migration 0017 : réductions des promotions (10 à 20 %), réglées dans Admin > Promotions
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, avant de déployer la version qui l'utilise.
-- Sans risque : crée une nouvelle table, aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`PromotionRate` (
  `promotionId` VARCHAR(64) NOT NULL,
  `percent` INTEGER NOT NULL DEFAULT 10,
  `active` BOOLEAN NOT NULL DEFAULT false,
  `updatedBy` VARCHAR(191) NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`promotionId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT COUNT(*) AS `promotions_reglees` FROM `anabomg1_anabo_roadtrip`.`PromotionRate`;
