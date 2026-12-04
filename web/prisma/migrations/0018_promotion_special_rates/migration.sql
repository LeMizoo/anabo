-- AlterTable
ALTER TABLE `PromotionRate` ADD COLUMN `specialRates` TEXT NULL,
    ADD COLUMN `showSpecialPrice` BOOLEAN NOT NULL DEFAULT false;
