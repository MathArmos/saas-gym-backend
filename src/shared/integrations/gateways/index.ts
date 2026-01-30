/**
 * Gateway Exports
 * Centraliza exportações de todos os gateways e suas interfaces
 */

// Factory principal
export { default as PaymentGatewayFactory } from './PaymentGatewayFactory';
export type { GatewayConfig } from './PaymentGatewayFactory';

// Adapters específicos (use a Factory preferencialmente)
export { default as AsaasGatewayAdapter } from './asaas/AsaasGatewayAdapter';
export { default as MockGatewayAdapter } from './mock/MockGatewayAdapter';

// Re-exporta interfaces do IPaymentGateway
export type {
    GatewayProvider,
    GatewayEnvironment,
    PaymentCycle,
    BillingType,
    BillingCycle,
    IGatewayCredentials,
    IGatewayValidationResult,
    IAddress,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse,
    ICreditCard,
    ICreditCardHolderInfo,
    CreateSubscriptionData,
    SubscriptionResponse,
    CreatePaymentData,
    PaymentResponse,
    WebhookEventType,
    IGatewayWebhookEvent,
    ICustomerGateway,
    ISubscriptionGateway,
    IPaymentGatewayOperations,
    IWebhookGateway,
    IPaymentGateway,
    IFullPaymentGateway
} from '../interfaces/IPaymentGateway';
