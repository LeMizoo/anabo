-- CreateTable
CREATE TABLE `EmailMessage` (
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
