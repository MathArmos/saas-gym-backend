export interface Member {
    id: string;
    tenantId: string;
    serialCatraca?: string;
    name: string;
    cpf: string;
    birthDate: Date;
    gender?: string;
    address?: string;
    phone: string;
    email: string;
    planId: string;
    enrollmentDate: Date;
    membershipStartsAt?: Date;
    membershipExpiresAt?: Date;
    status: string;
    paymentMethod: string;
    asaasCustomerId?: string;
    asaasSubscriptionId?: string;
    createdByUserId?: string;
    createdAt: Date;
    updatedAt: Date;
}