/*
  Warnings:

  - A unique constraint covering the columns `[tenantId,cpf]` on the table `admins` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[tenantId,cpf]` on the table `users` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "admins" ADD COLUMN     "cpf" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "cpf" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "admins_tenantId_cpf_key" ON "admins"("tenantId", "cpf");

-- CreateIndex
CREATE UNIQUE INDEX "users_tenantId_cpf_key" ON "users"("tenantId", "cpf");
