-- CreateTable
CREATE TABLE "saas_webhook_logs" (
    "id" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saas_webhook_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" TEXT NOT NULL,
    "gatewayEventId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "tenantId" TEXT,
    "subscriptionId" TEXT,
    "paymentId" TEXT,
    "payload" JSONB NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT true,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "saas_webhook_logs_processed_idx" ON "saas_webhook_logs"("processed");

-- CreateIndex
CREATE INDEX "saas_webhook_logs_createdAt_idx" ON "saas_webhook_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_gatewayEventId_key" ON "webhook_events"("gatewayEventId");

-- CreateIndex
CREATE INDEX "webhook_events_gatewayEventId_idx" ON "webhook_events"("gatewayEventId");

-- CreateIndex
CREATE INDEX "webhook_events_tenantId_idx" ON "webhook_events"("tenantId");

-- CreateIndex
CREATE INDEX "webhook_events_subscriptionId_idx" ON "webhook_events"("subscriptionId");
