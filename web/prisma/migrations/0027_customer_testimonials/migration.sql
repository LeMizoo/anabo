-- Témoignages des clients (espace « Mes voyages »), publiés après validation
CREATE TABLE `CustomerTestimonial` (
    `id` VARCHAR(30) NOT NULL,
    `quoteId` VARCHAR(30) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `authorName` VARCHAR(80) NOT NULL,
    `authorCountry` VARCHAR(80) NULL,
    `rating` INTEGER NOT NULL DEFAULT 5,
    `content` TEXT NOT NULL,
    `locale` VARCHAR(2) NOT NULL DEFAULT 'fr',
    `circuitSlug` VARCHAR(191) NULL,
    `circuitTitle` VARCHAR(191) NULL,
    `status` VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    `reviewedAt` DATETIME(3) NULL,
    `reviewedBy` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CustomerTestimonial_quoteId_key`(`quoteId`),
    INDEX `CustomerTestimonial_status_createdAt_idx`(`status`, `createdAt`),
    INDEX `CustomerTestimonial_circuitSlug_idx`(`circuitSlug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
