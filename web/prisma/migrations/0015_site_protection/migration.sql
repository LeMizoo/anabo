-- CreateTable
CREATE TABLE `SiteProtectionSettings` (
    `id` VARCHAR(30) NOT NULL DEFAULT 'default',
    `disableRightClick` BOOLEAN NOT NULL DEFAULT false,
    `updatedBy` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
