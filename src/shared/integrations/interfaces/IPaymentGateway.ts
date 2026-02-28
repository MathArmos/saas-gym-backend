/**
 * Interfaces genéricas para gateways de pagamento
 * Permite trocar de provider (Asaas, Stripe, PagSeguro) sem alterar o código do sistema
 */

// ============================================================================
// TIPOS BASE
// ============================================================================

export type GatewayProvider = 'ASAAS' | 'STRIPE' | 'PAGSEGURO' | 'MOCK';
export type GatewayEnvironment = 'SANDBOX' | 'PRODUCTION';
export type PaymentCycle = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'SEMIANNUALLY' | 'YEARLY';
export type BillingType = 'PIX' | 'CREDIT_CARD' | 'BOLETO' | 'DEBIT' | 'OTHER';

// Alias para compatibilidade
export type BillingCycle = PaymentCycle;

// ============================================================================
// CREDENCIAIS E VALIDAÇÃO
// ============================================================================

export interface IGatewayCredentials {
    provider: GatewayProvider;
    apiKey: string;
    environment: GatewayEnvironment;
    webhookSecret?: string;
}

export interface IGatewayValidationResult {
    isValid: boolean;
    accountName?: string;
    accountEmail?: string;
    accountId?: string;
    error?: string;
}

// ============================================================================
// CUSTOMER (Cliente do gateway)
// ============================================================================

export interface IAddress {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
}

export interface CreateCustomerData {
    name: string;
    document: string;           // CPF ou CNPJ
    email?: string;
    phone?: string;
    mobilePhone?: string;
    externalReference?: string;
    address?: IAddress;
}

export interface UpdateCustomerData {
    name?: string;
    email?: string;
    phone?: string;
    mobilePhone?: string;
    address?: IAddress;
}

export interface CustomerResponse {
    id: string;
    name: string;
    document: string;
    email: string | null;
    phone: string | null;
    mobilePhone: string | null;
    externalReference: string | null;
    createdAt?: Date;
}

// ============================================================================
// CREDIT CARD (Cartão de crédito)
// ============================================================================

export interface ICreditCard {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    cvv: string;
}

export interface ICreditCardHolderInfo {
    name: string;
    email: string;
    document: string;
    postalCode: string;
    addressNumber: string;
    addressComplement?: string | null;
    phone?: string | null;
    mobilePhone?: string | null;
}

// ============================================================================
// SUBSCRIPTION (Assinatura recorrente)
// ============================================================================

export interface CreateSubscriptionData {
    customerId: string;
    billingType: BillingType;
    value: number;              // Em reais (não centavos)
    cycle: PaymentCycle;
    startDate: string;          // YYYY-MM-DD
    description?: string;
    externalReference?: string;
    // Para cartão de crédito
    creditCard?: ICreditCard;
    creditCardHolderInfo?: ICreditCardHolderInfo;
    remoteIp?: string;
}

export interface SubscriptionResponse {
    id: string;
    customerId: string;
    billingType: BillingType;
    value: number;
    cycle: PaymentCycle;
    startDate: string;
    status: string;
    description: string | null;
    externalReference: string | null;
    createdAt?: Date;
}

// ============================================================================
// PAYMENT (Cobrança avulsa)
// ============================================================================

export interface CreatePaymentData {
    customerId: string;
    billingType: BillingType;
    value: number;              // Em reais
    dueDate: string;            // YYYY-MM-DD
    description?: string;
    externalReference?: string;
}

export interface PaymentResponse {
    id: string;
    customerId: string;
    billingType: BillingType;
    value: number;
    netValue: number;
    dueDate: string;
    paymentDate: string | null;
    status: string;
    description: string | null;
    invoiceUrl: string | null;
    pixQrCodeUrl: string | null;
    boletoUrl: string | null;
    externalReference: string | null;
}

// ============================================================================
// WEBHOOK
// ============================================================================

export type WebhookEventType =
    | 'PAYMENT_CREATED'
    | 'PAYMENT_CONFIRMED'
    | 'PAYMENT_RECEIVED'
    | 'PAYMENT_OVERDUE'
    | 'PAYMENT_REFUNDED'
    | 'PAYMENT_DELETED'
    | 'SUBSCRIPTION_CREATED'
    | 'SUBSCRIPTION_UPDATED'
    | 'SUBSCRIPTION_DELETED'
    | 'UNKNOWN';

export interface IGatewayWebhookEvent {
    eventType: WebhookEventType;
    paymentId?: string;
    subscriptionId?: string;
    customerId?: string;
    amount?: number;
    status?: string;
    rawPayload: unknown;
}

// ============================================================================
// INTERFACES DE GATEWAY
// ============================================================================

export interface ICustomerGateway {
    createCustomer(data: CreateCustomerData): Promise<CustomerResponse>;
    getCustomer(customerId: string): Promise<CustomerResponse | null>;
    updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse>;
    deleteCustomer(customerId: string): Promise<{ deleted: boolean }>;
}

export interface ISubscriptionGateway {
    createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse>;
    getSubscription(subscriptionId: string): Promise<SubscriptionResponse | null>;
    cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse>;
}

export interface IPaymentGatewayOperations {
    createPayment(data: CreatePaymentData): Promise<PaymentResponse>;
    getPayment(paymentId: string): Promise<PaymentResponse | null>;
    resendPaymentNotification(paymentId: string): Promise<boolean>;
    receivePaymentManual(paymentId: string, paymentDate: string, value: number): Promise<PaymentResponse>;
    cancelPayment(paymentId: string): Promise<boolean>;
}

export interface IWebhookGateway {
    parseWebhook(payload: unknown, signature?: string): IGatewayWebhookEvent;
    verifyWebhookSignature(payload: unknown, signature: string): boolean;
}

// ============================================================================
// INTERFACE PRINCIPAL DO GATEWAY
// ============================================================================

export interface IPaymentGateway extends ICustomerGateway, ISubscriptionGateway {
    // Identificação do provider
    readonly provider: GatewayProvider;

    // Validação de credenciais
    validateCredentials(): Promise<IGatewayValidationResult>;
}

// Interface completa com todas as operações
export interface IFullPaymentGateway extends IPaymentGateway, IPaymentGatewayOperations, IWebhookGateway {}
