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
    status: string;
    markedAsPaidBy?: string;
    markedAsPaidAt?: Date;
    createdAt: Date;
    updatedAt: Date;
}
