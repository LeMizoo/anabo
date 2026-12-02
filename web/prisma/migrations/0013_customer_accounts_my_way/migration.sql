-- CreateTable
CREATE TABLE `CustomerAccount` (
    `googleSubject` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `name` VARCHAR(150) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `CustomerAccount_email_key`(`email`),
    PRIMARY KEY (`googleSubject`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CustomerCartItem` (
    `id` VARCHAR(30) NOT NULL,
    `googleSubject` VARCHAR(191) NOT NULL,
    `circuitSlug` VARCHAR(191) NOT NULL,
    `circuitTitle` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `CustomerCartItem_googleSubject_idx`(`googleSubject`),
    UNIQUE INDEX `CustomerCartItem_googleSubject_circuitSlug_key`(`googleSubject`, `circuitSlug`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CustomerCartItem` ADD CONSTRAINT `CustomerCartItem_googleSubject_fkey` FOREIGN KEY (`googleSubject`) REFERENCES `CustomerAccount`(`googleSubject`) ON DELETE CASCADE ON UPDATE CASCADE;
