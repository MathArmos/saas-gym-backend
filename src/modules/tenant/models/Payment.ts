import { PaymentStatus } from './enums';

export interface Payment {
    id: string;
    tenantId: string;
    memberId: string;
    amountCents: number;
    dueDate: Date;
    paymentDate?: Date;
    description?: string;
    gatewayPaymentId?: string;
    gatewayInvoiceUrl?: string;
    status: PaymentStatus;
    markedAsPaidBy?: string;
    markedAsPaidAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
