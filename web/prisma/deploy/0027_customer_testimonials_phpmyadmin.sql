-- ANABO Roadtrip — migration 0027 : témoignages des clients depuis « Mes voyages » (15/12/2026)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Crée seulement la table CustomerTestimonial (aucune donnée existante n'est modifiée). Peut être relancé sans risque.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`CustomerTestimonial` (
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

-- Contrôle : la table existe et est vide (0) au premier passage
SELECT COUNT(*) AS `temoignages` FROM `anabomg1_anabo_roadtrip`.`CustomerTestimonial`;
