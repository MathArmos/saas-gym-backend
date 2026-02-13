export enum SaasRole {
    SUPER_ADMIN = 'SUPER_ADMIN',
    SUPPORT = 'SUPPORT',
    DEVELOPER = 'DEVELOPER'
}

export enum TenantStatus {
    ACTIVE = 'ACTIVE',
    SUSPENDED = 'SUSPENDED',
    CANCELLED = 'CANCELLED'
}

export enum SubscriptionStatus {
    PENDING = 'PENDING',
    GATEWAY_PENDING = 'GATEWAY_PENDING',
    ACTIVE = 'ACTIVE',
    SUSPENDED = 'SUSPENDED',
    CANCELLED = 'CANCELLED',
    GATEWAY_FAILED = 'GATEWAY_FAILED'
}

export enum SaasPaymentMethod {
    BOLETO = 'BOLETO',
    CREDIT_CARD = 'CREDIT_CARD',
    PIX = 'PIX',
    DEBIT_CARD = 'DEBIT_CARD',
    UNDEFINED = 'UNDEFINED'
}

export enum SaasInterval {
    MONTHLY = 'MONTHLY',
    QUARTERLY = 'QUARTERLY',
    SEMIANNUALLY = 'SEMIANNUALLY',
    YEARLY = 'YEARLY'
}