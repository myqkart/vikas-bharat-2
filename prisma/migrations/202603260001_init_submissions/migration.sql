-- CreateTable
CREATE TABLE `career_applications` (
    `id` VARCHAR(191) NOT NULL,
    `roleSlug` VARCHAR(191) NOT NULL,
    `roleTitle` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `location` VARCHAR(191) NOT NULL,
    `experience` VARCHAR(191) NOT NULL,
    `notice` VARCHAR(191) NULL,
    `currentCtc` VARCHAR(191) NULL,
    `expectedCtc` VARCHAR(191) NULL,
    `message` TEXT NULL,
    `resumeKey` VARCHAR(512) NOT NULL,
    `resumeName` VARCHAR(191) NOT NULL,
    `resumeSize` INTEGER NOT NULL,
    `resumeType` VARCHAR(191) NOT NULL,
    `status` ENUM('new', 'reviewing', 'contacted', 'shortlisted', 'rejected', 'hired', 'closed') NOT NULL DEFAULT 'new',
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `career_applications_email_idx`(`email`),
    INDEX `career_applications_roleSlug_idx`(`roleSlug`),
    INDEX `career_applications_status_idx`(`status`),
    INDEX `career_applications_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `contact_inquiries` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `company` VARCHAR(191) NULL,
    `service` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `message` TEXT NULL,
    `status` ENUM('new', 'reviewing', 'contacted', 'shortlisted', 'rejected', 'hired', 'closed') NOT NULL DEFAULT 'new',
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `contact_inquiries_email_idx`(`email`),
    INDEX `contact_inquiries_service_idx`(`service`),
    INDEX `contact_inquiries_status_idx`(`status`),
    INDEX `contact_inquiries_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `marketing_leads` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `phone` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `industry` VARCHAR(191) NOT NULL,
    `state` VARCHAR(191) NOT NULL,
    `source` VARCHAR(191) NOT NULL DEFAULT 'lead_modal',
    `status` ENUM('new', 'reviewing', 'contacted', 'shortlisted', 'rejected', 'hired', 'closed') NOT NULL DEFAULT 'new',
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `marketing_leads_email_idx`(`email`),
    INDEX `marketing_leads_phone_idx`(`phone`),
    INDEX `marketing_leads_status_idx`(`status`),
    INDEX `marketing_leads_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

