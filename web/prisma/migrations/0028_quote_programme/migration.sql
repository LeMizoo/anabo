-- Programme personnalisé d'une demande (PDF « Programme personnalisé »)
CREATE TABLE `QuoteProgramme` (
    `quoteId` VARCHAR(30) NOT NULL,
    `title` VARCHAR(191) NULL,
    `intro` TEXT NULL,
    `days` TEXT NOT NULL,
    `sharedWithClient` BOOLEAN NOT NULL DEFAULT false,
    `updatedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`quoteId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
