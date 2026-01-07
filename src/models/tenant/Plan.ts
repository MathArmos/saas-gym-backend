import { PlanInterval } from '../enums';

export interface Plan {
    id: string;
    tenantId: string;
    name: string;
    description?: string;
    priceCents: number;
    interval: PlanInterval;
    trialDays: number;
    isActive: boolean;
    modalityId: string;
    createdAt: Date;
    updatedAt: Date;
}