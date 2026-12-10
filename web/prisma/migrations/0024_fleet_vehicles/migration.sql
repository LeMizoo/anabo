-- CreateTable
CREATE TABLE `FleetVehicle` (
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

-- AlterTable
ALTER TABLE `QuoteRequest` ADD COLUMN `assignedVehicleId` VARCHAR(30) NULL;
CREATE INDEX `QuoteRequest_assignedVehicleId_idx` ON `QuoteRequest`(`assignedVehicleId`);
