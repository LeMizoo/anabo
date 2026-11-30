-- ============================================================
-- ANABO Roadtrip — Migration 0012 : nombre de véhicules par modèle
--   * VehicleType.fleetCount : véhicules de ce modèle dans la flotte
--   * Flotte au 30/11/2026 : 5 Toyota Prado (4x4), 3 Hyundai Grand Starex
--   * Désactive le doublon « minivan2 » (même modèle que « minivan »)
-- Compatible MariaDB 10.11 — relançable sans risque.
-- Effectuer une sauvegarde avant exécution.
-- À exécuter AVANT de déployer l'archive du site.
-- ============================================================

ALTER TABLE `anabomg1_anabo_roadtrip`.`VehicleType`
  ADD COLUMN IF NOT EXISTS `fleetCount` INT NOT NULL DEFAULT 0;

UPDATE `anabomg1_anabo_roadtrip`.`VehicleType` SET `fleetCount` = 5, `name` = 'Toyota Prado (4x4)', `updatedAt` = NOW(3) WHERE `code` = '4x4';
UPDATE `anabomg1_anabo_roadtrip`.`VehicleType` SET `fleetCount` = 3, `updatedAt` = NOW(3) WHERE `code` = 'minivan';
UPDATE `anabomg1_anabo_roadtrip`.`VehicleType` SET `active` = 0, `updatedAt` = NOW(3) WHERE `code` = 'minivan2';

SELECT `code`, `name`, `capacity`, `fleetCount`, `pricePerDay`, `active` FROM `anabomg1_anabo_roadtrip`.`VehicleType` ORDER BY `active` DESC, `name`;
