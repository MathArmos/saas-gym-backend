import { SaasInterval } from './enums';

export interface SaasPlan {
    id: string;
    name: string;
    interval: SaasInterval;
    priceCents: number;
    paymentMethods: string[];
    features: any | null;
    gatewayProductId: string | null;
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
    gatewayProductId?: string;
}

export interface UpdateSaasPlanData {
    name?: string;
    interval?: SaasInterval;
    priceCents?: number;
    paymentMethods?: string[];
    features?: any;
    gatewayProductId?: string;
    isActive?: boolean;
}