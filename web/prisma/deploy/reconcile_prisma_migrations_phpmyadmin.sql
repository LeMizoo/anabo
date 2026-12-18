-- ANABO Roadtrip — réconciliation de la table _prisma_migrations (créé lors de l'audit du 14/12/2026, régénéré à chaque migration)
-- Compatible MariaDB 10.11. À exécuter dans phpMyAdmin après sauvegarde, APRÈS le script 0029.
-- Les migrations 0001 à 0029 ont été appliquées à la main (scripts phpMyAdmin) ; Prisma ne le sait pas toujours.
-- Ce script les déclare « appliquées » dans _prisma_migrations, comme « prisma migrate resolve --applied » :
-- il ajoute seulement les lignes absentes (une ligne existante n'est jamais modifiée) et ne touche à aucune autre table.
-- Après lui, « prisma migrate deploy » ne tenterait plus de rejouer d'anciennes migrations.

CREATE TABLE IF NOT EXISTS `anabomg1_anabo_roadtrip`.`_prisma_migrations` (
    `id` VARCHAR(36) NOT NULL,
    `checksum` VARCHAR(64) NOT NULL,
    `finished_at` DATETIME(3) NULL,
    `migration_name` VARCHAR(255) NOT NULL,
    `logs` TEXT NULL,
    `rolled_back_at` DATETIME(3) NULL,
    `started_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `applied_steps_count` INTEGER UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '7c97940918bc5d8668d93b6f67103ad9460861973d9bfe1ebee421e3d9fb483c', NOW(3), '0001_init', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0001_init' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '05401e9c97b9dbbe1a39003f9545c832bf2789b5df534edd45113b19933f3d14', NOW(3), '0002_pricing', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0002_pricing' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '3c415c7abf7d46698004411a0746016ceccef07d86e2aa08f326caf732837db7', NOW(3), '0003_quote_estimate', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0003_quote_estimate' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '572f181562bdb6a5111bf911814e4bbbd892d28f8369380a850b0c90ce4831da', NOW(3), '0004_pricing_packages', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0004_pricing_packages' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '0c44ea175f7d5d4419fc8b7c550d3cb2e0f2d3460cfb613fd257991b9dab9d96', NOW(3), '0005_vehicle_types_and_circuit_durations', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0005_vehicle_types_and_circuit_durations' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '7db52a893bf8d458da17c2e0d4401a91bc9d069653f909802c9a7370f408293b', NOW(3), '0006_client_acceptance_and_push', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0006_client_acceptance_and_push' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'f212a584a47c15c4feb7f8e3d929f4845c84ac1ffe1ed03f7618f8695b5310cf', NOW(3), '0007_payment_settings_deposit', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0007_payment_settings_deposit' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'dee3c6b5a20886f2fa228c74f9df69b4aeb8593d44c4dc4b51576db57c3b5ad1', NOW(3), '0008_quote_archive', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0008_quote_archive' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'e587e0954f2a673390f3d11c54c94f5bd90c6a1dfc43ca3b169e069c1689c237', NOW(3), '0009_empty_return_rules', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0009_empty_return_rules' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '6699004a126a8f9889481f28797231b0df89db41a4557bb655e797391a4a82a1', NOW(3), '0010_driver_role_accounting', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0010_driver_role_accounting' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '4fa5634611f02e4e3b17815b0ec5660f5f0eaa414ea9d90cf007a56a27693d86', NOW(3), '0011_trip_amount_breakdown', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0011_trip_amount_breakdown' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '91aaed3c2a160e62c5ff302fc42565cb7cd28b4c01ef0bf0eae6310e70a32827', NOW(3), '0012_vehicle_fleet_count', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0012_vehicle_fleet_count' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '12e2c0f33ae3e6de72c5019285c283d6f02c04cc6f38a8fc63ab4a5e4223987d', NOW(3), '0013_customer_accounts_my_way', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0013_customer_accounts_my_way' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '6ae2e267a757ce22697ab0228551a069d7526bb158a611241c772cb06840c115', NOW(3), '0014_fuel_estimate', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0014_fuel_estimate' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'bbd7832b74ec57f38e9d067d6e54481033e96d3fe5737530ff92e46225034b27', NOW(3), '0015_site_protection', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0015_site_protection' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '23e3afdd57a483406ef4cce58e84423ac8515525279e035b3d0efeaacc0d87b9', NOW(3), '0016_quote_modifications', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0016_quote_modifications' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '3e1561b8a6dfa3d69e4cf22ca091b3092047836703c855d19638b61754bae4dd', NOW(3), '0017_promotion_rates', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0017_promotion_rates' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '3497eca040be39245a969e320eae9d50a4893f4359c57abf217c96adef6b20f4', NOW(3), '0018_promotion_special_rates', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0018_promotion_special_rates' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '877f4cb26b0eab3cff2d86f3929b5a49bb9c5db571c908f4b28b2d47db134284', NOW(3), '0019_quote_service_source', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0019_quote_service_source' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '019c5ca7208426af52a08006d02e2144098d93c7b78d4dc93cd663ba6df0cdd8', NOW(3), '0020_quote_interactions_negotiation', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0020_quote_interactions_negotiation' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'e1f371abc271765df8d6062e8a73fe4cdd1a94063af87a054d66d9856340f60a', NOW(3), '0021_quote_payments', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0021_quote_payments' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '48ced59c2c0706ccf8bf6882654389dedf406a39cc3cec301b8f9cdd4a58f1e2', NOW(3), '0022_quote_documents', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0022_quote_documents' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '8b7bde0dda1da17aa61c22b6f6506f88f285ad462aee727e284505c516e2569d', NOW(3), '0023_fuel_included', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0023_fuel_included' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '1228304867577fd3f54524fd44edab3f29fc89f12e12e967e00a0625663fa58c', NOW(3), '0024_fleet_vehicles', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0024_fleet_vehicles' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'd6a3fdf35c81dba9a9fb3adf521a31a1e27db9e3d2db89e599f87072aa64b23a', NOW(3), '0025_rate_limits', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0025_rate_limits' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'c00ea7331b9ba11e5cbfae78fa809966d7b06256bef9b4e5570544daef6e4f67', NOW(3), '0026_quote_test_class', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0026_quote_test_class' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '794236e4edc43a13c6bcfc11780b1bdd032b08ff2b7a7a791be62ebeb4b09098', NOW(3), '0027_customer_testimonials', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0027_customer_testimonials' AND `rolled_back_at` IS NULL);

INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), '91a00eb272638f15386f3100aefe057bd05d3bdc20742117879cc30bc04f8023', NOW(3), '0028_quote_programme', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0028_quote_programme' AND `rolled_back_at` IS NULL);
INSERT INTO `anabomg1_anabo_roadtrip`.`_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `started_at`, `applied_steps_count`)
SELECT UUID(), 'babffe4c926d84f7b9bc0e326348d729a9739ab4e8394024e85fa3621ae575a7', NOW(3), '0029_email_messages', 'Appliquée à la main (phpMyAdmin), déclarée par le script de réconciliation', NOW(3), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `migration_name` = '0029_email_messages' AND `rolled_back_at` IS NULL);

-- Contrôle : 29 lignes attendues (0001_init à 0029_email_messages)
SELECT `migration_name`, `finished_at` FROM `anabomg1_anabo_roadtrip`.`_prisma_migrations` WHERE `rolled_back_at` IS NULL ORDER BY `migration_name`;
