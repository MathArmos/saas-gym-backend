import { SubscriptionStatus } from './enums';

export interface Subscription {
    id: string;
    tenantId: string;
    planId: string;
    status: SubscriptionStatus;
    startDate: Date;
    endDate?: Date;
    asaasSubscriptionId?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSubscriptionData {
    tenantId: string;
    planId: string;
}

export interface UpdateSubscriptionData {
    status?: SubscriptionStatus;
    endDate?: Date;
}