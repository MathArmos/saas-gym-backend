/*
  Warnings:

  - The `role` column on the `admins` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `role` column on the `users` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "SaasRole" AS ENUM ('SUPER_ADMIN', 'SUPPORT', 'DEVELOPER');

-- CreateEnum
CREATE TYPE "TenantRole" AS ENUM ('ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST');

-- AlterTable
ALTER TABLE "admins" DROP COLUMN "role",
ADD COLUMN     "role" "TenantRole" NOT NULL DEFAULT 'ADMIN';

-- AlterTable
ALTER TABLE "users" DROP COLUMN "role",
ADD COLUMN     "role" "TenantRole" NOT NULL DEFAULT 'RECEPTIONIST';

-- DropEnum
DROP TYPE "Role";

-- CreateTable
CREATE TABLE "saas_admins" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "SaasRole" NOT NULL DEFAULT 'SUPER_ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "saas_admins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "saas_admins_email_key" ON "saas_admins"("email");
