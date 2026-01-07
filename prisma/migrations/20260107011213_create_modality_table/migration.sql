-- CreateTable
CREATE TABLE "modalities" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "modalities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "modalities_tenantId_idx" ON "modalities"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "modalities_tenantId_name_key" ON "modalities"("tenantId", "name");
