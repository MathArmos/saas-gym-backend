-- CreateEnum
CREATE TYPE "AccessControlDeviceStatus" AS ENUM ('CONNECTED', 'DISCONNECTED', 'ERROR');

-- CreateEnum
CREATE TYPE "AccessDirection" AS ENUM ('ENTRY', 'EXIT');

-- AlterTable
ALTER TABLE "members" ADD COLUMN     "biometriaCadastrada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "biometriaCadastradaEm" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "access_control_devices" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "port" INTEGER NOT NULL,
    "deviceNumber" INTEGER NOT NULL,
    "password" TEXT NOT NULL,
    "deviceType" TEXT NOT NULL DEFAULT 'catraca-tupa',
    "status" "AccessControlDeviceStatus" NOT NULL DEFAULT 'DISCONNECTED',
    "lastHeartbeat" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "access_control_devices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "access_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "direction" "AccessDirection" NOT NULL,
    "accessGranted" BOOLEAN NOT NULL,
    "biometryVerified" BOOLEAN NOT NULL DEFAULT false,
    "peripheral" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "access_control_devices_deviceId_key" ON "access_control_devices"("deviceId");

-- CreateIndex
CREATE INDEX "access_control_devices_tenantId_idx" ON "access_control_devices"("tenantId");

-- CreateIndex
CREATE INDEX "access_control_devices_tenantId_status_idx" ON "access_control_devices"("tenantId", "status");

-- CreateIndex
CREATE INDEX "access_logs_tenantId_memberId_idx" ON "access_logs"("tenantId", "memberId");

-- CreateIndex
CREATE INDEX "access_logs_tenantId_deviceId_timestamp_idx" ON "access_logs"("tenantId", "deviceId", "timestamp");

-- CreateIndex
CREATE INDEX "access_logs_tenantId_timestamp_idx" ON "access_logs"("tenantId", "timestamp");

-- AddForeignKey
ALTER TABLE "access_control_devices" ADD CONSTRAINT "access_control_devices_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "access_logs" ADD CONSTRAINT "access_logs_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "access_control_devices"("id") ON DELETE CASCADE ON UPDATE CASCADE;
