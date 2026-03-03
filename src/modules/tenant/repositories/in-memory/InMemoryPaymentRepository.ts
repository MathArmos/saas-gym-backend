import { randomUUID } from 'crypto';
import { Payment, CreatePayment, UpdatePayment, MarkAsPaid } from '../../models/Payment';
import { PaymentStatus } from '../../models/enums';
import { IPaymentRepository } from '../IPaymentRepository';

class InMemoryPaymentRepository implements IPaymentRepository {
    private payments: Payment[] = [];

    async create(
        data: CreatePayment,
        gatewayPaymentId?: string | null,
        gatewayInvoiceUrl?: string | null
    ): Promise<Payment> {
        const payment: Payment = {
            id: randomUUID(),
            tenantId: data.tenantId,
            memberId: data.memberId,
            amountCents: data.amountCents,
            dueDate: data.dueDate,
            paymentDate: null,
            description: data.description || null,
            gatewayPaymentId: gatewayPaymentId || null,
            gatewayInvoiceUrl: gatewayInvoiceUrl || null,
            status: PaymentStatus.PENDING,
            idempotencyKey: data.idempotencyKey || null,
            retryCount: 0,
            lastRetryAt: null,
            markedAsPaidBy: null,
            markedAsPaidAt: null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.payments.push(payment);
        return payment;
    }

    async findAll(tenantId: string, filters?: import('../IPaymentRepository').PaymentFilters): Promise<Payment[]> {
        let results = this.payments.filter(p => p.tenantId === tenantId);

        if (filters?.status) {
            results = results.filter(p => p.status === filters.status);
        }

        if (filters?.memberId) {
            results = results.filter(p => p.memberId === filters.memberId);
        }

        return results;
    }

    async findById(id: string, tenantId: string): Promise<Payment | null> {
        return this.payments.find(p => p.id === id && p.tenantId === tenantId) || null;
    }

    async findByMemberId(memberId: string, tenantId: string): Promise<Payment[]> {
        return this.payments.filter(p => p.memberId === memberId && p.tenantId === tenantId);
    }

    async findGatewayPending(tenantId: string): Promise<Payment[]> {
        return this.payments.filter(
            p => p.tenantId === tenantId && p.status === PaymentStatus.GATEWAY_PENDING
        );
    }

    async update(id: string, tenantId: string, data: UpdatePayment): Promise<Payment | null> {
        const index = this.payments.findIndex(p => p.id === id && p.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentPayment = this.payments[index]!;
        const updatedPayment: Payment = {
            ...currentPayment,
            amountCents: data.amountCents ?? currentPayment.amountCents,
            dueDate: data.dueDate ?? currentPayment.dueDate,
            description: data.description !== undefined ? (data.description || null) : currentPayment.description,
            gatewayPaymentId: data.gatewayPaymentId !== undefined ? data.gatewayPaymentId : currentPayment.gatewayPaymentId,
            gatewayInvoiceUrl: data.gatewayInvoiceUrl !== undefined ? data.gatewayInvoiceUrl : currentPayment.gatewayInvoiceUrl,
            status: data.status ?? currentPayment.status,
            retryCount: data.retryCount ?? currentPayment.retryCount,
            lastRetryAt: data.lastRetryAt !== undefined ? data.lastRetryAt : currentPayment.lastRetryAt,
            paymentDate: data.paymentDate !== undefined ? data.paymentDate : currentPayment.paymentDate,
            updatedAt: new Date()
        };

        this.payments[index] = updatedPayment;
        return updatedPayment;
    }

    async markAsPaid(id: string, tenantId: string, data: MarkAsPaid): Promise<Payment | null> {
        const index = this.payments.findIndex(p => p.id === id && p.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentPayment = this.payments[index]!;
        const updatedPayment: Payment = {
            ...currentPayment,
            status: PaymentStatus.MANUAL,
            paymentDate: new Date(),
            markedAsPaidBy: data.markedAsPaidBy,
            markedAsPaidAt: new Date(),
            updatedAt: new Date()
        };

        this.payments[index] = updatedPayment;
        return updatedPayment;
    }

    async cancel(id: string, tenantId: string): Promise<Payment | null> {
        const index = this.payments.findIndex(p => p.id === id && p.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentPayment = this.payments[index]!;
        const updatedPayment: Payment = {
            ...currentPayment,
            status: PaymentStatus.CANCELLED,
            updatedAt: new Date()
        };

        this.payments[index] = updatedPayment;
        return updatedPayment;
    }

    // Utility method for tests
    clear(): void {
        this.payments = [];
    }

    // Utility method for tests - allows forcing any field update bypassing type constraints
    _forceUpdate(id: string, tenantId: string, data: Partial<Payment>): void {
        const index = this.payments.findIndex(p => p.id === id && p.tenantId === tenantId);
        if (index !== -1) {
            this.payments[index] = { ...this.payments[index]!, ...data, updatedAt: new Date() };
        }
    }
}

export default InMemoryPaymentRepository;
