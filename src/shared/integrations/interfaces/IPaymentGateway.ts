// ============================================================================
// Generic Payment Gateway Interfaces
// Permite trocar de gateway (Asaas, Stripe, PagSeguro) sem alterar os services
// ============================================================================

// Billing types suportados (genérico)
export type BillingType = 'BOLETO' | 'CREDIT_CARD' | 'PIX' | 'DEBIT' | 'OTHER';

// Ciclos de cobrança (genérico)
export type BillingCycle = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'SEMIANNUALLY' | 'YEARLY';

// ============================================================================
// Customer (Cliente no gateway)
// ============================================================================

export interface CreateCustomerData {
    name: string;
    document: string;          // CPF ou CNPJ
    email?: string;
    phone?: string;
    externalReference?: string;
    address?: {
        postalCode?: string;
        street?: string;
        number?: string;
        neighborhood?: string;
        city?: string;
        state?: string;
    };
}

export interface UpdateCustomerData {
    name?: string;
    email?: string;
    phone?: string;
    address?: {
        postalCode?: string;
        street?: string;
        number?: string;
        neighborhood?: string;
    };
}

export interface CustomerResponse {
    id: string;
    name: string;
    document: string;
    email: string | null;
    phone: string | null;
    externalReference: string | null;
}

// ============================================================================
// Subscription (Assinatura recorrente)
// ============================================================================

export interface CreateSubscriptionData {
    customerId: string;
    billingType: BillingType;
    value: number;             // Em reais (não centavos)
    cycle: BillingCycle;
    startDate: string;         // YYYY-MM-DD
    description?: string;
    externalReference?: string;
}

export interface SubscriptionResponse {
    id: string;
    customerId: string;
    billingType: BillingType;
    value: number;
    cycle: BillingCycle;
    startDate: string;
    status: string;
    description: string | null;
    externalReference: string | null;
}

// ============================================================================
// Payment Gateway Interface (Contrato principal)
// ============================================================================

export interface ICustomerGateway {
    createCustomer(data: CreateCustomerData): Promise<CustomerResponse>;
    getCustomer(customerId: string): Promise<CustomerResponse>;
    updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse>;
    deleteCustomer(customerId: string): Promise<{ deleted: boolean }>;
}

export interface ISubscriptionGateway {
    createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse>;
    getSubscription(subscriptionId: string): Promise<SubscriptionResponse>;
    cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse>;
}

// Interface combinada para gateways que suportam ambos
export interface IPaymentGateway extends ICustomerGateway, ISubscriptionGateway {}