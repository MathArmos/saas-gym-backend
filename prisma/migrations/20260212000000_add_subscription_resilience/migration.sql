-- AlterEnum
ALTER TYPE "SubscriptionStatus" ADD VALUE 'GATEWAY_PENDING';
ALTER TYPE "SubscriptionStatus" ADD VALUE 'GATEWAY_FAILED';

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN "idempotencyKey" TEXT,
ADD COLUMN "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastRetryAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "subscriptions_idempotencyKey_key" ON "subscriptions"("idempotencyKey");
