-- ANABO Roadtrip — migration 0022 : documents des demandes (fichiers rangés dans un dossier privé du serveur)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Sans risque : crée une nouvelle table ; aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`QuoteDocument` (
  `id` VARCHAR(30) NOT NULL,
  `quoteId` VARCHAR(30) NOT NULL,
  `kind` VARCHAR(20) NOT NULL,
  `originalName` VARCHAR(191) NOT NULL,
  `storedName` VARCHAR(191) NOT NULL,
  `mimeType` VARCHAR(100) NOT NULL,
  `size` INTEGER NOT NULL,
  `source` VARCHAR(10) NOT NULL,
  `uploadedBy` VARCHAR(191) NOT NULL,
  `note` VARCHAR(500) NULL,
  `sharedWithClient` BOOLEAN NOT NULL DEFAULT false,
  `seenAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deletedAt` DATETIME(3) NULL,
  `deletedBy` VARCHAR(191) NULL,
  INDEX `QuoteDocument_quoteId_createdAt_idx`(`quoteId`, `createdAt`),
  INDEX `QuoteDocument_source_seenAt_idx`(`source`, `seenAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT COUNT(*) AS `documents` FROM `anabomg1_anabo_roadtrip`.`QuoteDocument`;
