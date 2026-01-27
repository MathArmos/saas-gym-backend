import { PlanInterval } from './enums';

export interface Plan {
    id: string;
    tenantId: string;
    name: string;
    description: string | null;
    priceCents: number;
    interval: PlanInterval;
    trialDays: number;
    isActive: boolean;
    modalityId: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreatePlanData {
    tenantId: string;
    name: string;
    description?: string;
    priceCents: number;
    interval: PlanInterval;
    trialDays?: number;
    modalityId: string;
}

export interface UpdatePlanData {
    name?: string;
    description?: string;
    priceCents?: number;
    interval?: PlanInterval;
    trialDays?: number;
    isActive?: boolean;
    modalityId?: string;
}