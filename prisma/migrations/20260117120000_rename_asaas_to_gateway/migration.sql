-- Rename asaas* columns to gateway* for provider-agnostic naming

-- Tenant table
ALTER TABLE "tenants" RENAME COLUMN "asaasApiKey" TO "gatewayApiKey";
ALTER TABLE "tenants" RENAME COLUMN "asaasCustomerId" TO "gatewayCustomerId";

-- SaasPlan table
ALTER TABLE "saas_plans" RENAME COLUMN "asaasProductId" TO "gatewayProductId";

-- Subscription table
ALTER TABLE "subscriptions" RENAME COLUMN "asaasSubscriptionId" TO "gatewaySubscriptionId";

-- Member table
ALTER TABLE "members" RENAME COLUMN "asaasCustomerId" TO "gatewayCustomerId";
ALTER TABLE "members" RENAME COLUMN "asaasSubscriptionId" TO "gatewaySubscriptionId";

-- Payment table
ALTER TABLE "payments" RENAME COLUMN "asaasPaymentId" TO "gatewayPaymentId";
ALTER TABLE "payments" RENAME COLUMN "asaasInvoiceUrl" TO "gatewayInvoiceUrl";

-- Rename unique index
ALTER INDEX "payments_tenantId_asaasPaymentId_key" RENAME TO "payments_tenantId_gatewayPaymentId_key";
