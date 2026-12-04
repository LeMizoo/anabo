-- ANABO Roadtrip — migration 0021 : paiements multiples et reçus numérotés
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Sans risque : crée une nouvelle table ; aucune donnée existante n'est modifiée.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`QuotePayment` (
  `id` VARCHAR(30) NOT NULL,
  `quoteId` VARCHAR(30) NOT NULL,
  `receiptNumber` VARCHAR(20) NOT NULL,
  `kind` VARCHAR(10) NOT NULL,
  `amount` INTEGER NOT NULL,
  `currency` VARCHAR(3) NOT NULL,
  `receivedAmount` INTEGER NULL,
  `receivedCurrency` VARCHAR(3) NULL,
  `method` VARCHAR(30) NOT NULL DEFAULT 'MOBILE_MONEY',
  `reference` VARCHAR(120) NULL,
  `paidAt` DATETIME(3) NOT NULL,
  `note` VARCHAR(500) NULL,
  `createdBy` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `cancelledAt` DATETIME(3) NULL,
  `cancelledBy` VARCHAR(191) NULL,
  `cancelReason` VARCHAR(191) NULL,
  UNIQUE INDEX `QuotePayment_receiptNumber_key`(`receiptNumber`),
  INDEX `QuotePayment_quoteId_paidAt_idx`(`quoteId`, `paidAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT COUNT(*) AS `paiements` FROM `anabomg1_anabo_roadtrip`.`QuotePayment`;
