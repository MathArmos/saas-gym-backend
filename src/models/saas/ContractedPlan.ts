export interface ContractedPlan {
    id: string;
    tenantId: string;
    paymentPlanId: string;
    status: string;
    startDate: Date;
    endDate?: Date;
    createdAt: Date;
    updatedAt: Date;
}