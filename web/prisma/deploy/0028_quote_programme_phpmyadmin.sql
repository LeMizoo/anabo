-- ANABO Roadtrip — migration 0028 : programme personnalisé d'une demande (17/12/2026)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde. Peut être lancé avant ou après le déploiement :
-- sans cette table, le bloc « Programme personnalisé » de l'Admin l'indique simplement, tout le reste fonctionne.
-- Crée seulement la table QuoteProgramme (aucune donnée existante n'est modifiée). Peut être relancé sans risque.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`QuoteProgramme` (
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

-- Contrôle : la table existe et est vide (0) au premier passage
SELECT COUNT(*) AS `programmes` FROM `anabomg1_anabo_roadtrip`.`QuoteProgramme`;
