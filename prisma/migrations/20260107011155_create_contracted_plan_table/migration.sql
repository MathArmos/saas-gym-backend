-- CreateEnum
CREATE TYPE "ContractedPlanStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'CANCELLED');

-- CreateTable
CREATE TABLE "contracted_plans" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "paymentPlanId" TEXT NOT NULL,
    "status" "ContractedPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contracted_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contracted_plans_tenantId_idx" ON "contracted_plans"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "contracted_plans_tenantId_paymentPlanId_key" ON "contracted_plans"("tenantId", "paymentPlanId");
