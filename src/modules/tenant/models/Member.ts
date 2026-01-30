import { Gender, MemberStatus, PaymentMethod } from './enums';

export interface Member {
    id: string;
    tenantId: string;
    serialCatraca: string | null;
    name: string;
    cpf: string;
    birthDate: string;
    gender: Gender | null;
    address: string | null;
    addressNumber: string | null;
    addressComplement: string | null;
    postalCode: string | null;
    phone: string;
    mobilePhone: string | null;
    email: string;
    planId: string;
    enrollmentDate: Date;
    membershipStartsAt: Date | null;
    membershipExpiresAt: Date | null;
    status: MemberStatus;
    paymentMethod: PaymentMethod;
    gatewayCustomerId: string | null;
    gatewaySubscriptionId: string | null;
    createdByUserId: string | null;
    createdAt: Date;
    updatedAt: Date;
}

// Dados do cartão de crédito - NUNCA salvar no banco, apenas enviar ao gateway
export interface CreditCardData {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    ccv: string;
}

export interface CreateMemberData {
    tenantId: string;
    name: string;
    cpf: string;
    birthDate: string;
    gender?: Gender;
    address?: string;
    addressNumber?: string;
    addressComplement?: string;
    postalCode?: string;
    phone: string;
    mobilePhone?: string;
    email: string;
    planId: string;
    paymentMethod: PaymentMethod;
    serialCatraca?: string;
    membershipStartsAt?: Date;
    createdByUserId?: string;
    // Dados para integração com gateway (não salvos no banco)
    creditCard?: CreditCardData;
    remoteIp?: string;
}

export interface UpdateMemberData {
    name?: string;
    gender?: Gender;
    address?: string;
    addressNumber?: string;
    addressComplement?: string;
    postalCode?: string;
    phone?: string;
    mobilePhone?: string;
    email?: string;
    planId?: string;
    paymentMethod?: PaymentMethod;
    serialCatraca?: string;
    membershipStartsAt?: Date;
    membershipExpiresAt?: Date;
    status?: MemberStatus;
}
