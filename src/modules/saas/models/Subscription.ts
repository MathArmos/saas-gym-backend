import { $Enums } from "@prisma/client";
import { SubscriptionStatus } from "./enums";

export interface Subscription {
    id: string;
    tenantId: string;
    planId: string;
    status: $Enums.SubscriptionStatus;
    startDate: Date;
    endDate: Date | null;
    gatewaySubscriptionId: string | null;
    idempotencyKey: string | null;
    retryCount: number;
    lastRetryAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasSubscriptionData {
    tenantId: string;
    planId: string;
    startDate?: Date;
    endDate?: Date;
    gatewaySubscriptionId?: string | null;
    status?: $Enums.SubscriptionStatus | SubscriptionStatus;
    retryCount?: number;
    lastRetryAt?: Date | null;
    idempotencyKey?: string | null;
}

export interface UpdateSaasSubscriptionData {
    status?: $Enums.SubscriptionStatus;
    planId?: string;
    startDate?: Date;
    endDate?: Date;
    gatewaySubscriptionId?: string;
}

// Input types for Service layer (from Controller validation)
export interface CreateSaasSubscriptionInput {
    tenantId: string;
    planId: string;
    billingType: 'BOLETO' | 'CREDIT_CARD' | 'PIX' | 'UNDEFINED';
    idempotencyKey?: string;
}

export interface UpdateSaasSubscriptionInput {
    status?: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
}
