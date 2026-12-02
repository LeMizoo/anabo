-- ANABO Roadtrip — migration 0013 : comptes clients Google et panier My Way
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde,
-- avant de déployer le code qui utilise ces tables.
-- Ce script ne modifie et ne supprime aucune demande de devis existante.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`CustomerAccount` (
  `googleSubject` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `name` VARCHAR(150) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`googleSubject`),
  UNIQUE KEY `CustomerAccount_email_key` (`email`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`CustomerCartItem` (
  `id` VARCHAR(30) NOT NULL,
  `googleSubject` VARCHAR(191) NOT NULL,
  `circuitSlug` VARCHAR(191) NOT NULL,
  `circuitTitle` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `CustomerCartItem_googleSubject_circuitSlug_key` (`googleSubject`, `circuitSlug`),
  KEY `CustomerCartItem_googleSubject_idx` (`googleSubject`),
  CONSTRAINT `CustomerCartItem_googleSubject_fkey`
    FOREIGN KEY (`googleSubject`)
    REFERENCES `anabomg1_anabo_roadtrip`.`CustomerAccount` (`googleSubject`)
    ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

SELECT `googleSubject`, `email`, `name`, `createdAt` FROM `anabomg1_anabo_roadtrip`.`CustomerAccount` LIMIT 0;
SELECT `id`, `googleSubject`, `circuitSlug`, `circuitTitle`, `createdAt` FROM `anabomg1_anabo_roadtrip`.`CustomerCartItem` LIMIT 0;
