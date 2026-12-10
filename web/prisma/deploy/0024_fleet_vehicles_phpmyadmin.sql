-- ANABO Roadtrip — migration 0024 : véhicules de la flotte (immatriculation, chauffeur titulaire)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Crée une table vide et ajoute une colonne vide aux demandes. Aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`FleetVehicle` (
    `id` VARCHAR(30) NOT NULL,
    `vehicleTypeCode` VARCHAR(120) NOT NULL,
    `registration` VARCHAR(30) NOT NULL,
    `nickname` VARCHAR(80) NULL,
    `defaultDriverId` VARCHAR(30) NULL,
    `active` BOOLEAN NOT NULL DEFAULT true,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    UNIQUE INDEX `FleetVehicle_registration_key`(`registration`),
    INDEX `FleetVehicle_active_idx`(`active`),
    INDEX `FleetVehicle_vehicleTypeCode_idx`(`vehicleTypeCode`),
    INDEX `FleetVehicle_defaultDriverId_idx`(`defaultDriverId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `anabomg1_anabo_roadtrip`.`QuoteRequest` ADD COLUMN IF NOT EXISTS `assignedVehicleId` VARCHAR(30) NULL;
CREATE INDEX IF NOT EXISTS `QuoteRequest_assignedVehicleId_idx` ON `anabomg1_anabo_roadtrip`.`QuoteRequest`(`assignedVehicleId`);

SELECT COUNT(*) AS vehicules FROM `anabomg1_anabo_roadtrip`.`FleetVehicle`;
SHOW COLUMNS FROM `anabomg1_anabo_roadtrip`.`QuoteRequest` LIKE 'assignedVehicleId';
