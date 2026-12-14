-- Classement « Test » des demandes de devis
ALTER TABLE `QuoteRequest` ADD COLUMN `testAt` DATETIME(3) NULL;
CREATE INDEX `QuoteRequest_testAt_idx` ON `QuoteRequest`(`testAt`);
