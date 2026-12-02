-- ANABO Roadtrip — migration 0014 : estimation séparée du carburant
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde,
-- avant de déployer le code qui utilise ces paramètres.
-- Les valeurs de consommation et de prix restent modifiables dans l’admin.

ALTER TABLE `anabomg1_anabo_roadtrip`.`EmptyReturnRule`
  ADD COLUMN IF NOT EXISTS `returnDistanceKm` INTEGER NULL,
  ADD COLUMN IF NOT EXISTS `ferryDistanceKm` INTEGER NULL;

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`FuelPricingSettings` (
  `id` VARCHAR(30) NOT NULL DEFAULT 'default',
  `pricePerLitreMGA` INTEGER NOT NULL DEFAULT 4800,
  `averageConsumptionLPer100Km` DECIMAL(6, 2) NOT NULL DEFAULT 16.00,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT IGNORE INTO `anabomg1_anabo_roadtrip`.`FuelPricingSettings`
  (`id`, `pricePerLitreMGA`, `averageConsumptionLPer100Km`, `updatedAt`)
VALUES ('default', 4800, 16.00, NOW(3));

SELECT `id`, `pricePerLitreMGA`, `averageConsumptionLPer100Km`, `updatedAt`
FROM `anabomg1_anabo_roadtrip`.`FuelPricingSettings`;

SELECT `label`, `returnDistanceKm`, `ferryDistanceKm`
FROM `anabomg1_anabo_roadtrip`.`EmptyReturnRule`
ORDER BY `sortOrder`;
