export interface Plan {
    id: string;
    tenantId: string;
    name: string;
    description?: string;
    priceCents: number;
    interval: string;
    trialDays: number;
    isActive: boolean;
    modalityId: string;
    createdAt: Date;
    updatedAt: Date;
}