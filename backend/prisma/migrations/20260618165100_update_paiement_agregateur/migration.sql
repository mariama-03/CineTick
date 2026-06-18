/*
  Warnings:

  - You are about to drop the column `waveTransactionId` on the `paiement` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[referenceLocale]` on the table `Paiement` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `referenceLocale` to the `Paiement` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `paiement` DROP COLUMN `waveTransactionId`,
    ADD COLUMN `referenceLocale` VARCHAR(191) NOT NULL,
    ADD COLUMN `transactionId` VARCHAR(191) NULL,
    MODIFY `methode` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Paiement_referenceLocale_key` ON `Paiement`(`referenceLocale`);
