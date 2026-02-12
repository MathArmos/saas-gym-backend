-- AlterEnum
ALTER TYPE "PaymentStatus" ADD VALUE 'GATEWAY_PENDING';
ALTER TYPE "PaymentStatus" ADD VALUE 'GATEWAY_FAILED';

-- AlterTable
ALTER TABLE "payments" ADD COLUMN "idempotencyKey" TEXT,
ADD COLUMN "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastRetryAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "payments_idempotencyKey_key" ON "payments"("idempotencyKey");
