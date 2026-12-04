-- AlterTable
ALTER TABLE `QuoteRequest` ADD COLUMN `proposedAmount` INTEGER NULL,
    ADD COLUMN `discountAmount` INTEGER NULL,
    ADD COLUMN `discountReason` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `QuoteInteraction` (
    `id` VARCHAR(30) NOT NULL,
    `quoteId` VARCHAR(30) NOT NULL,
    `occurredAt` DATETIME(3) NOT NULL,
    `channel` VARCHAR(20) NOT NULL,
    `direction` VARCHAR(10) NOT NULL,
    `summary` TEXT NOT NULL,
    `author` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `QuoteInteraction_quoteId_occurredAt_idx`(`quoteId`, `occurredAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
