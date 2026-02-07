// Customer Types
export interface CreateAsaasCustomerData {
    name: string;
    cpfCnpj: string;
    email?: string;
    phone?: string;
    mobilePhone?: string;
    externalReference?: string;
    postalCode?: string;
    address?: string;
    addressNumber?: string;
    province?: string;
    notificationDisabled?: boolean;
}

export interface UpdateAsaasCustomerData {
    name?: string;
    email?: string;
    phone?: string;
    mobilePhone?: string;
    postalCode?: string;
    address?: string;
    addressNumber?: string;
    province?: string;
    notificationDisabled?: boolean;
}

export interface AsaasCustomerResponse {
    id: string;
    name: string;
    cpfCnpj: string;
    email: string | null;
    phone: string | null;
    mobilePhone: string | null;
    postalCode: string | null;
    address: string | null;
    addressNumber: string | null;
    province: string | null;
    city: number | null;
    externalReference: string | null;
    notificationDisabled: boolean;
    deleted: boolean;
}

// Subscription Types
export type AsaasBillingType = 'BOLETO' | 'CREDIT_CARD' | 'PIX' | 'UNDEFINED';
export type AsaasCycle = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'SEMIANNUALLY' | 'YEARLY';

// Credit Card Types (for subscription with credit card)
export interface AsaasCreditCard {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    ccv: string;
}

export interface AsaasCreditCardHolderInfo {
    name: string;
    email: string;
    cpfCnpj: string;
    postalCode: string;
    addressNumber: string;
    addressComplement?: string | null;
    phone?: string | null;
    mobilePhone?: string | null;
}

export interface CreateAsaasSubscriptionData {
    customer: string;
    billingType: AsaasBillingType;
    value: number;
    cycle: AsaasCycle;
    nextDueDate: string;
    description?: string;
    externalReference?: string;
    // Credit card fields (required when billingType is CREDIT_CARD)
    creditCard?: AsaasCreditCard;
    creditCardHolderInfo?: AsaasCreditCardHolderInfo;
    remoteIp?: string;
}

export interface AsaasSubscriptionResponse {
    id: string;
    customer: string;
    billingType: AsaasBillingType;
    value: number;
    cycle: AsaasCycle;
    nextDueDate: string;
    description: string | null;
    status: string;
    externalReference: string | null;
}

// Payment Types
export interface CreateAsaasPaymentData {
    customer: string;
    billingType: AsaasBillingType;
    value: number;
    dueDate: string;
    description?: string;
    externalReference?: string;
}

export interface AsaasPaymentResponse {
    id: string;
    customer: string;
    billingType: AsaasBillingType;
    value: number;
    netValue: number;
    dueDate: string;
    paymentDate: string | null;
    status: string;
    description: string | null;
    invoiceUrl: string | null;
    bankSlipUrl: string | null;
    pixQrCodeUrl: string | null;
    externalReference: string | null;
}

// Error Types
export interface AsaasErrorResponse {
    errors: Array<{
        code: string;
        description: string;
    }>;
}
