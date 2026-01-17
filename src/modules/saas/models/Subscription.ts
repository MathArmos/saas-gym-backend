export interface Subscription {
    id: string;
    tenantId: string;
    planId: string;
    status: string;
    startDate: Date;
    endDate: Date | null;
    gatewaySubscriptionId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasSubscriptionData {
    tenantId: string;
    planId: string;
    startDate?: Date;
    endDate?: Date;
    gatewaySubscriptionId?: string;
}

export interface UpdateSaasSubscriptionData {
    status?: string;
    endDate?: Date;
    gatewaySubscriptionId?: string;
}
