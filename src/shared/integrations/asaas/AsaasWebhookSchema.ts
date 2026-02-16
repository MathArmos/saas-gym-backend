import { object, string, mixed, InferType } from 'yup';

export const AsaasWebhookSchema = object({
    id: string().required('Event ID is required'),  // ID único do evento para idempotência

    event: string()
        .required('Event is required')
        .oneOf([
            'PAYMENT_CREATED', 'PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED',
            'PAYMENT_OVERDUE', 'PAYMENT_REFUNDED', 'PAYMENT_DELETED',
            'PAYMENT_RESTORED', 'PAYMENT_ANTICIPATED',
            'PAYMENT_AWAITING_RISK_ANALYSIS', 'PAYMENT_APPROVED_BY_RISK_ANALYSIS',
            'PAYMENT_REPROVED_BY_RISK_ANALYSIS', 'PAYMENT_CREDIT_CARD_CAPTURE_REFUSED',
            'PAYMENT_CHARGEBACK_REQUESTED', 'PAYMENT_CHARGEBACK_DISPUTE'
        ], 'Invalid event type'),

    payment: object({
        id: string().required(),
        subscription: string().optional(),
        customer: string().required(),
        value: mixed().required(),
        status: string().required(),
        confirmedDate: string().optional(),
        paymentDate: string().optional()
    }).optional()
}).strict().noUnknown(true, 'Unknown field in payload');

export type AsaasWebhookPayload = InferType<typeof AsaasWebhookSchema>;
