import { Gender, MemberStatus, PaymentMethod } from './enums';

export interface Member {
    id: string;
    tenantId: string;
    serialCatraca?: string;
    name: string;
    cpf: string;
    birthDate: Date;
    gender?: Gender;
    address?: string;
    phone: string;
    email: string;
    planId: string;
    enrollmentDate: Date;
    membershipStartsAt?: Date;
    membershipExpiresAt?: Date;
    status: MemberStatus;
    paymentMethod: PaymentMethod;
    gatewayCustomerId?: string;
    gatewaySubscriptionId?: string;
    createdByUserId?: string;
    createdAt: Date;
    updatedAt: Date;
}