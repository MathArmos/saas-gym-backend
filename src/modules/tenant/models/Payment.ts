import { PaymentStatus } from './enums';

export interface Payment {
    id: string;
    tenantId: string;
    memberId: string;
    amountCents: number;
    dueDate: Date;
    paymentDate: Date | null;
    description: string | null;
    gatewayPaymentId: string | null;
    gatewayInvoiceUrl: string | null;
    status: PaymentStatus;
    idempotencyKey: string | null;
    retryCount: number;
    lastRetryAt: Date | null;
    markedAsPaidBy: string | null;
    markedAsPaidAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

// Using TypeScript utility types instead of separate interfaces
export type CreatePayment = Pick<Payment, 'tenantId' | 'memberId' | 'amountCents' | 'dueDate'> & {
    description?: string;
    idempotencyKey?: string;
};

export type UpdatePayment = Partial<Pick<Payment, 'amountCents' | 'dueDate' | 'description' | 'gatewayPaymentId' | 'gatewayInvoiceUrl' | 'status' | 'retryCount' | 'lastRetryAt' | 'paymentDate'>>;

export type MarkAsPaid = {
    markedAsPaidBy: string;
};
