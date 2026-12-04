-- ANABO Roadtrip — migration 0019 : type de prestation et origine du contact des demandes
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, AVANT de déployer la version qui l'utilise.
-- Sans risque : ajoute trois colonnes facultatives et deux index ; aucune donnée existante n'est modifiée.
-- Les demandes existantes restent vides : le site les considère comme venant du site, type déduit du circuit.

ALTER TABLE `anabomg1_anabo_roadtrip`.`QuoteRequest`
  ADD COLUMN IF NOT EXISTS `serviceType` VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS `contactSource` VARCHAR(30) NULL,
  ADD COLUMN IF NOT EXISTS `sourceDetail` VARCHAR(191) NULL;

CREATE INDEX IF NOT EXISTS `QuoteRequest_serviceType_idx` ON `anabomg1_anabo_roadtrip`.`QuoteRequest`(`serviceType`);
CREATE INDEX IF NOT EXISTS `QuoteRequest_contactSource_idx` ON `anabomg1_anabo_roadtrip`.`QuoteRequest`(`contactSource`);

SELECT COUNT(*) AS `demandes`, SUM(`serviceType` IS NULL) AS `type_a_deduire` FROM `anabomg1_anabo_roadtrip`.`QuoteRequest`;
