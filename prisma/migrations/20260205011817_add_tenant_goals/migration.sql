-- CreateTable
CREATE TABLE "tenant_goals" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "revenueCents" INTEGER NOT NULL,
    "membersCount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_goals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "tenant_goals_tenantId_idx" ON "tenant_goals"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_goals_tenantId_year_month_key" ON "tenant_goals"("tenantId", "year", "month");

-- AddForeignKey
ALTER TABLE "tenant_goals" ADD CONSTRAINT "tenant_goals_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;
