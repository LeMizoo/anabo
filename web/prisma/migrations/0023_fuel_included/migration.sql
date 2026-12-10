-- Carburant compris dans le devis : taux de change fixe et part carburant de la ventilation
ALTER TABLE `FuelPricingSettings` ADD COLUMN `mgaPerEur` INTEGER NULL;
ALTER TABLE `FuelPricingSettings` ALTER COLUMN `pricePerLitreMGA` SET DEFAULT 4200;
ALTER TABLE `QuoteRequest` ADD COLUMN `fuelAmount` INTEGER NULL;
