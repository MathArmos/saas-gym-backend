export interface SaasPlan {
    id: string;
    name: string;
    priceCents: number;
    paymentMethods: string[];
    features?: string;
    asaasProductId?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasPlanData {
    name: string;
    priceCents: number;
    paymentMethods: string[];
    features?: string;
}

export interface UpdateSaasPlanData {
    name?: string;
    priceCents?: number;
    paymentMethods?: string[];
    features?: string;
}