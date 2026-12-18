-- ANABO Roadtrip — migration 0029 : copie des e-mails envoyés aux clients (18/12/2026)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde. Peut être lancé avant ou après le déploiement :
-- sans cette table, les e-mails partent normalement, mais leur contenu n'est pas conservé (l'Admin l'indique).
-- Crée seulement la table EmailMessage (aucune donnée existante n'est modifiée). Peut être relancé sans risque.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`EmailMessage` (
    `id` VARCHAR(30) NOT NULL,
    `toEmail` VARCHAR(191) NOT NULL,
    `reference` VARCHAR(32) NULL,
    `kind` VARCHAR(40) NOT NULL,
    `subject` VARCHAR(255) NOT NULL,
    `html` MEDIUMTEXT NOT NULL,
    `attachments` VARCHAR(500) NULL,
    `status` VARCHAR(10) NOT NULL,
    `error` VARCHAR(500) NULL,
    `resendId` VARCHAR(100) NULL,
    `sentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `EmailMessage_toEmail_sentAt_idx`(`toEmail`, `sentAt`),
    INDEX `EmailMessage_reference_idx`(`reference`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Contrôle : la table existe et est vide (0) au premier passage
SELECT COUNT(*) AS `emails` FROM `anabomg1_anabo_roadtrip`.`EmailMessage`;
