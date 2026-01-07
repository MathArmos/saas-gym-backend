import { PaymentStatus } from '../enums';

export interface Payment {
    id: string;
    tenantId: string;
    memberId: string;
    amountCents: number;
    dueDate: Date;
    paymentDate?: Date;
    description?: string;
    asaasPaymentId?: string;
    asaasInvoiceUrl?: string;
    status: PaymentStatus;
    markedAsPaidBy?: string;
    markedAsPaidAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
