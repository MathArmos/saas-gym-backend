-- CreateEnum
CREATE TYPE "WellhubCheckinStatus" AS ENUM ('PENDING', 'VALIDATED', 'FAILED');

-- CreateTable
CREATE TABLE "wellhub_gym_configs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wellhubGymId" INTEGER NOT NULL,
    "webhookSecret" TEXT,
    "authToken" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wellhub_gym_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wellhub_users" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wellhubId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wellhub_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wellhub_checkins" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "wellhubUserId" TEXT NOT NULL,
    "wellhubGymId" INTEGER NOT NULL,
    "productId" INTEGER,
    "productDescription" TEXT,
    "status" "WellhubCheckinStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "webhookReceivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wellhub_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wellhub_gym_configs_tenantId_key" ON "wellhub_gym_configs"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "wellhub_gym_configs_wellhubGymId_key" ON "wellhub_gym_configs"("wellhubGymId");

-- CreateIndex
CREATE INDEX "wellhub_users_tenantId_idx" ON "wellhub_users"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "wellhub_users_tenantId_wellhubId_key" ON "wellhub_users"("tenantId", "wellhubId");

-- CreateIndex
CREATE INDEX "wellhub_checkins_tenantId_idx" ON "wellhub_checkins"("tenantId");

-- CreateIndex
CREATE INDEX "wellhub_checkins_tenantId_status_idx" ON "wellhub_checkins"("tenantId", "status");

-- CreateIndex
CREATE INDEX "wellhub_checkins_tenantId_createdAt_idx" ON "wellhub_checkins"("tenantId", "createdAt");

-- AddForeignKey
ALTER TABLE "wellhub_gym_configs" ADD CONSTRAINT "wellhub_gym_configs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wellhub_users" ADD CONSTRAINT "wellhub_users_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wellhub_checkins" ADD CONSTRAINT "wellhub_checkins_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wellhub_checkins" ADD CONSTRAINT "wellhub_checkins_wellhubUserId_fkey" FOREIGN KEY ("wellhubUserId") REFERENCES "wellhub_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
