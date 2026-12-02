-- AlterTable
ALTER TABLE `EmptyReturnRule` ADD COLUMN `returnDistanceKm` INTEGER NULL,
    ADD COLUMN `ferryDistanceKm` INTEGER NULL;

-- CreateTable
CREATE TABLE `FuelPricingSettings` (
    `id` VARCHAR(30) NOT NULL DEFAULT 'default',
    `pricePerLitreMGA` INTEGER NOT NULL DEFAULT 4800,
    `averageConsumptionLPer100Km` DECIMAL(6, 2) NOT NULL DEFAULT 16.00,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
