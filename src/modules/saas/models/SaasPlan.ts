import { SaasInterval } from './enums';

export interface SaasPlan {
    id: string;
    name: string;
    interval: SaasInterval;
    priceCents: number;
    paymentMethods: string[];
    features: any | null;
    asaasProductId: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasPlanData {
    name: string;
    interval: SaasInterval;
    priceCents: number;
    paymentMethods: string[];
    features?: any;
    asaasProductId?: string;
}

export interface UpdateSaasPlanData {
    name?: string;
    interval?: SaasInterval;
    priceCents?: number;
    paymentMethods?: string[];
    features?: any;
    asaasProductId?: string;
    isActive?: boolean;
}