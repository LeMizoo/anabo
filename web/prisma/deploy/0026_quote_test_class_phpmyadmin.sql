-- ANABO Roadtrip — migration 0026 : classement « Test » des demandes de devis (14/12/2026)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- 1) Ajoute la colonne testAt ; 2) classe en « Test » TOUTES les demandes existantes (aucune n'est supprimée).
-- Peut être relancé sans risque : le classement n'a lieu qu'au PREMIER passage (s'il existe déjà une demande « Test »,
-- plus rien n'est classé, pour ne jamais toucher aux vraies demandes arrivées ensuite).

ALTER TABLE `anabomg1_anabo_roadtrip`.`QuoteRequest` ADD COLUMN IF NOT EXISTS `testAt` DATETIME(3) NULL;
CREATE INDEX IF NOT EXISTS `QuoteRequest_testAt_idx` ON `anabomg1_anabo_roadtrip`.`QuoteRequest`(`testAt`);

-- Toutes les demandes enregistrées jusqu'à maintenant sont des essais (premier passage uniquement)
SET @deja_classees = (SELECT COUNT(*) FROM `anabomg1_anabo_roadtrip`.`QuoteRequest` WHERE `testAt` IS NOT NULL);
UPDATE `anabomg1_anabo_roadtrip`.`QuoteRequest` SET `testAt` = NOW(3) WHERE `testAt` IS NULL AND @deja_classees = 0;

-- Contrôle (premier passage) : « restantes » doit valoir 0 et « test » le nombre total de demandes
SELECT SUM(`testAt` IS NOT NULL) AS `test`, SUM(`testAt` IS NULL) AS `restantes` FROM `anabomg1_anabo_roadtrip`.`QuoteRequest`;
