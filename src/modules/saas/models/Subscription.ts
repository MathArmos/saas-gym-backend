export interface Subscription {
    id: string;
    tenantId: string;
    planId: string;
    status: string;
    startDate: Date;
    endDate: Date | null;
    asaasSubscriptionId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasSubscriptionData {
    tenantId: string;
    planId: string;
    startDate?: Date;
    endDate?: Date;
    asaasSubscriptionId?: string;
}

export interface UpdateSaasSubscriptionData {
    status?: string;
    endDate?: Date;
    asaasSubscriptionId?: string;
}
