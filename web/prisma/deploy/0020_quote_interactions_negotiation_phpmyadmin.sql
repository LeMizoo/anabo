-- ANABO Roadtrip — migration 0020 : journal des échanges et négociation des devis
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, APRÈS la 0019 et AVANT de déployer la version qui l'utilise.
-- Sans risque : ajoute trois colonnes facultatives et crée une nouvelle table ; aucune donnée existante n'est modifiée.

ALTER TABLE `anabomg1_anabo_roadtrip`.`QuoteRequest`
  ADD COLUMN IF NOT EXISTS `proposedAmount` INTEGER NULL,
  ADD COLUMN IF NOT EXISTS `discountAmount` INTEGER NULL,
  ADD COLUMN IF NOT EXISTS `discountReason` VARCHAR(191) NULL;

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`QuoteInteraction` (
  `id` VARCHAR(30) NOT NULL,
  `quoteId` VARCHAR(30) NOT NULL,
  `occurredAt` DATETIME(3) NOT NULL,
  `channel` VARCHAR(20) NOT NULL,
  `direction` VARCHAR(10) NOT NULL,
  `summary` TEXT NOT NULL,
  `author` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `QuoteInteraction_quoteId_occurredAt_idx`(`quoteId`, `occurredAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT COUNT(*) AS `demandes`, (SELECT COUNT(*) FROM `anabomg1_anabo_roadtrip`.`QuoteInteraction`) AS `echanges` FROM `anabomg1_anabo_roadtrip`.`QuoteRequest`;
