// ============================================================================
// Generic Webhook Processor Interface
// Permite processar webhooks de diferentes gateways de forma uniforme
// ============================================================================

// Eventos de pagamento normalizados
export type PaymentEventType =
    | 'PAYMENT_CREATED'
    | 'PAYMENT_CONFIRMED'
    | 'PAYMENT_RECEIVED'
    | 'PAYMENT_OVERDUE'
    | 'PAYMENT_REFUNDED'
    | 'PAYMENT_CANCELLED'
    | 'PAYMENT_FAILED'
    | 'SUBSCRIPTION_CREATED'
    | 'SUBSCRIPTION_CANCELLED'
    | 'UNKNOWN';

// Payload normalizado do webhook
export interface NormalizedWebhookPayload {
    event: PaymentEventType;
    gatewayEventId: string;  // ID único do evento (para idempotência)
    source: 'asaas' | 'wellhub';  // Fonte do webhook
    gatewaySubscriptionId: string | null;
    gatewayPaymentId: string | null;
    gatewayCustomerId: string | null;
    value: number | null;
    paidAt: Date | null;
    rawPayload: unknown;  // Payload original para debug
}

// Resultado do processamento
export interface WebhookProcessResult {
    processed: boolean;
    message: string;
    event: PaymentEventType;
    tenantId?: string; // Opcional para contexto TENANT
}

// ============================================================================
// Webhook Processor Interface (Contrato principal)
// ============================================================================

export interface IWebhookProcessor {
    // Normaliza o payload específico do gateway para formato genérico
    normalizePayload(rawPayload: unknown): NormalizedWebhookPayload;

    // Valida se o payload é válido (assinatura, estrutura, etc)
    validatePayload(rawPayload: unknown): boolean;
}