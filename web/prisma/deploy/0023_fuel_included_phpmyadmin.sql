-- ANABO Roadtrip — migration 0023 : carburant compris dans le montant du devis
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Ajoute deux colonnes vides et règle le prix du litre à 4 200 Ar (consommation : 16 L/100 km).
-- Aucune donnée de devis existante n'est modifiée.

ALTER TABLE `anabomg1_anabo_roadtrip`.`FuelPricingSettings` ADD COLUMN IF NOT EXISTS `mgaPerEur` INTEGER NULL;
ALTER TABLE `anabomg1_anabo_roadtrip`.`FuelPricingSettings` ALTER COLUMN `pricePerLitreMGA` SET DEFAULT 4200;
ALTER TABLE `anabomg1_anabo_roadtrip`.`QuoteRequest` ADD COLUMN IF NOT EXISTS `fuelAmount` INTEGER NULL;

INSERT INTO `anabomg1_anabo_roadtrip`.`FuelPricingSettings` (`id`, `pricePerLitreMGA`, `averageConsumptionLPer100Km`, `updatedAt`)
VALUES ('default', 4200, 16.00, CURRENT_TIMESTAMP(3))
ON DUPLICATE KEY UPDATE `pricePerLitreMGA` = 4200, `averageConsumptionLPer100Km` = 16.00, `updatedAt` = CURRENT_TIMESTAMP(3);

SELECT `pricePerLitreMGA`, `averageConsumptionLPer100Km`, `mgaPerEur` FROM `anabomg1_anabo_roadtrip`.`FuelPricingSettings`;
