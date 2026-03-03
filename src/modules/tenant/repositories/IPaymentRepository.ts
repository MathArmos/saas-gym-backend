import { Payment, CreatePayment, UpdatePayment, MarkAsPaid } from '../models/Payment';
import { PaymentStatus } from '../models/enums';

export interface PaymentFilters {
    status?: PaymentStatus;
    memberId?: string;
}

export interface IPaymentRepository {
    create(data: CreatePayment, gatewayPaymentId?: string | null, gatewayInvoiceUrl?: string | null): Promise<Payment>;
    findAll(tenantId: string, filters?: PaymentFilters): Promise<Payment[]>;
    findById(id: string, tenantId: string): Promise<Payment | null>;
    findByMemberId(memberId: string, tenantId: string): Promise<Payment[]>;
    findGatewayPending(tenantId: string): Promise<Payment[]>;
    update(id: string, tenantId: string, data: UpdatePayment): Promise<Payment | null>;
    markAsPaid(id: string, tenantId: string, data: MarkAsPaid): Promise<Payment | null>;
    cancel(id: string, tenantId: string): Promise<Payment | null>;
}
