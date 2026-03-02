import {
    IWebhookProcessor,
    NormalizedWebhookPayload,
    PaymentEventType
} from '../interfaces';
import { AsaasWebhookSchema } from './AsaasWebhookSchema';

// ============================================================================
// Asaas Webhook Processor Adapter
// Normaliza webhooks do Asaas para o formato genérico
// ============================================================================

// Tipos específicos do payload Asaas
interface AsaasWebhookPayload {
    id: string;  // ID único do evento
    event: string;
    payment?: {
        id: string;
        subscription?: string;
        customer: string;
        value: number;
        status: string;
        confirmedDate?: string;
        paymentDate?: string;
    };
}

// Mapeamento de eventos Asaas -> Eventos genéricos
const ASAAS_EVENT_MAP: Record<string, PaymentEventType> = {
    'PAYMENT_CREATED': 'PAYMENT_CREATED',
    'PAYMENT_CONFIRMED': 'PAYMENT_CONFIRMED',
    'PAYMENT_RECEIVED': 'PAYMENT_RECEIVED',
    'PAYMENT_OVERDUE': 'PAYMENT_OVERDUE',
    'PAYMENT_REFUNDED': 'PAYMENT_REFUNDED',
    'PAYMENT_DELETED': 'PAYMENT_CANCELLED',
    'PAYMENT_RESTORED': 'PAYMENT_CREATED',
    'PAYMENT_ANTICIPATED': 'PAYMENT_RECEIVED',
    'PAYMENT_AWAITING_RISK_ANALYSIS': 'PAYMENT_CREATED',
    'PAYMENT_APPROVED_BY_RISK_ANALYSIS': 'PAYMENT_CONFIRMED',
    'PAYMENT_REPROVED_BY_RISK_ANALYSIS': 'PAYMENT_FAILED',
    'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED': 'PAYMENT_FAILED',
    'PAYMENT_CHARGEBACK_REQUESTED': 'PAYMENT_REFUNDED',
    'PAYMENT_CHARGEBACK_DISPUTE': 'PAYMENT_REFUNDED',
};

class AsaasWebhookProcessor implements IWebhookProcessor {

    normalizePayload(rawPayload: unknown): NormalizedWebhookPayload {
        const payload = rawPayload as AsaasWebhookPayload;

        const event = this.mapEvent(payload.event);
        const payment = payload.payment;

        return {
            event,
            gatewayEventId: payload.id,  // ID único do evento para idempotência
            source: 'asaas',
            gatewaySubscriptionId: payment?.subscription || null,
            gatewayPaymentId: payment?.id || null,
            gatewayCustomerId: payment?.customer || null,
            value: payment?.value || null,
            paidAt: payment?.paymentDate
                ? new Date(payment.paymentDate)
                : payment?.confirmedDate
                    ? new Date(payment.confirmedDate)
                    : null,
            rawPayload
        };
    }

    validatePayload(rawPayload: unknown): boolean {
        // Explicitly reject undefined and null
        if (rawPayload === undefined || rawPayload === null) {
            console.warn('[SECURITY] Invalid Asaas webhook payload: Payload is null or undefined');
            return false;
        }

        try {
            AsaasWebhookSchema.validateSync(rawPayload);
            return true;
        } catch (error: any) {
            console.warn('[SECURITY] Invalid Asaas webhook payload:', error.message);
            return false;
        }
    }

    private mapEvent(asaasEvent: string): PaymentEventType {
        return ASAAS_EVENT_MAP[asaasEvent] || 'UNKNOWN';
    }
}

export default AsaasWebhookProcessor;