import { ContractedPlanStatus } from '../enums';

export interface ContractedPlan {
    id: string;
    tenantId: string;
    paymentPlanId: string;
    status: ContractedPlanStatus;
    startDate: Date;
    endDate?: Date;
    createdAt: Date;
    updatedAt: Date;
}