-- ANABO Roadtrip — migration 0016 : historique des modifications de voyage
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, avant de déployer la version qui l'utilise.
-- Sans risque : crée une nouvelle table, aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`QuoteModification` (
  `id` VARCHAR(30) NOT NULL,
  `quoteId` VARCHAR(30) NOT NULL,
  `kind` VARCHAR(20) NOT NULL,
  `reason` TEXT NOT NULL,
  `previousCircuitSlug` VARCHAR(191) NULL,
  `previousCircuitTitle` VARCHAR(191) NULL,
  `previousStartDate` DATE NULL,
  `previousEndDate` DATE NULL,
  `previousTotalAmount` INTEGER NULL,
  `newCircuitSlug` VARCHAR(191) NULL,
  `newCircuitTitle` VARCHAR(191) NULL,
  `newStartDate` DATE NULL,
  `newEndDate` DATE NULL,
  `newTotalAmount` INTEGER NULL,
  `currency` VARCHAR(3) NULL,
  `createdBy` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `clientAcceptedAt` DATETIME(3) NULL,
  INDEX `QuoteModification_quoteId_createdAt_idx`(`quoteId`, `createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT COUNT(*) AS `modifications` FROM `anabomg1_anabo_roadtrip`.`QuoteModification`;
