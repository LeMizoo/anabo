-- AlterTable
ALTER TABLE `QuoteRequest` ADD COLUMN `serviceType` VARCHAR(30) NULL,
    ADD COLUMN `contactSource` VARCHAR(30) NULL,
    ADD COLUMN `sourceDetail` VARCHAR(191) NULL;

-- CreateIndex
CREATE INDEX `QuoteRequest_serviceType_idx` ON `QuoteRequest`(`serviceType`);

-- CreateIndex
CREATE INDEX `QuoteRequest_contactSource_idx` ON `QuoteRequest`(`contactSource`);
