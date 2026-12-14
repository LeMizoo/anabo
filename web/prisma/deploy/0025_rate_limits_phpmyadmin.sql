-- ANABO Roadtrip — migration 0025 : compteurs de tentatives partagés (connexion Admin, recherche d'un devis)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise
-- (sans la table, le site garde les compteurs en mémoire, comme avant : rien ne casse).
-- Crée une table vide. Aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`RateLimit` (
    `key` VARCHAR(191) NOT NULL,
    `count` INTEGER NOT NULL DEFAULT 0,
    `windowStart` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    INDEX `RateLimit_updatedAt_idx`(`updatedAt`),
    PRIMARY KEY (`key`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
