-- ANABO Roadtrip — migration 0015 : protection du site (clic droit)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde.
-- Sans risque : crée une petite table de réglage, aucune donnée existante n'est modifiée.
-- La protection est désactivée par défaut ; elle s'active depuis le tableau de bord (SUPER_ADMIN).

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`SiteProtectionSettings` (
  `id` VARCHAR(30) NOT NULL DEFAULT 'default',
  `disableRightClick` BOOLEAN NOT NULL DEFAULT false,
  `updatedBy` VARCHAR(191) NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT IGNORE INTO `anabomg1_anabo_roadtrip`.`SiteProtectionSettings`
  (`id`, `disableRightClick`, `updatedAt`)
VALUES ('default', false, NOW(3));

SELECT `id`, `disableRightClick`, `updatedBy`, `updatedAt`
FROM `anabomg1_anabo_roadtrip`.`SiteProtectionSettings`;
