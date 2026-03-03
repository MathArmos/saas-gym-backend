import prisma from '../../../../database/prisma';
import { Payment, CreatePayment, UpdatePayment, MarkAsPaid } from '../../models/Payment';
import { PaymentStatus } from '../../models/enums';
import { IPaymentRepository } from '../IPaymentRepository';

class PrismaPaymentRepository implements IPaymentRepository {

    private mapToPayment(data: any): Payment {
        return {
            ...data,
            status: data.status as PaymentStatus
        };
    }

    async create(
        data: CreatePayment,
        gatewayPaymentId?: string | null,
        gatewayInvoiceUrl?: string | null
    ): Promise<Payment> {
        const payment = await prisma.payment.create({
            data: {
                tenantId: data.tenantId,
                memberId: data.memberId,
                amountCents: data.amountCents,
                dueDate: data.dueDate,
                description: data.description || null,
                gatewayPaymentId: gatewayPaymentId || null,
                gatewayInvoiceUrl: gatewayInvoiceUrl || null,
                status: PaymentStatus.PENDING
            }
        });

        return this.mapToPayment(payment);
    }

    async findAll(tenantId: string, filters?: import('../IPaymentRepository').PaymentFilters): Promise<Payment[]> {
        const where: any = { tenantId };

        if (filters?.status) {
            where.status = filters.status;
        }

        if (filters?.memberId) {
            where.memberId = filters.memberId;
        }

        const payments = await prisma.payment.findMany({ where });

        return payments.map(p => this.mapToPayment(p));
    }

    async findById(id: string, tenantId: string): Promise<Payment | null> {
        const payment = await prisma.payment.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return payment ? this.mapToPayment(payment) : null;
    }

    async findByMemberId(memberId: string, tenantId: string): Promise<Payment[]> {
        const payments = await prisma.payment.findMany({
            where: {
                memberId,
                tenantId
            }
        });

        return payments.map(p => this.mapToPayment(p));
    }

    async findGatewayPending(tenantId: string): Promise<Payment[]> {
        const payments = await prisma.payment.findMany({
            where: {
                tenantId,
                status: PaymentStatus.GATEWAY_PENDING
            }
        });

        return payments.map(p => this.mapToPayment(p));
    }

    async update(id: string, tenantId: string, data: UpdatePayment): Promise<Payment | null> {
        const existingPayment = await this.findById(id, tenantId);

        if (!existingPayment) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.amountCents !== undefined) updateData.amountCents = data.amountCents;
        if (data.dueDate !== undefined) updateData.dueDate = data.dueDate;
        if (data.description !== undefined) updateData.description = data.description || null;
        if (data.gatewayPaymentId !== undefined) updateData.gatewayPaymentId = data.gatewayPaymentId;
        if (data.gatewayInvoiceUrl !== undefined) updateData.gatewayInvoiceUrl = data.gatewayInvoiceUrl;
        if (data.status !== undefined) updateData.status = data.status;
        if (data.retryCount !== undefined) updateData.retryCount = data.retryCount;
        if (data.lastRetryAt !== undefined) updateData.lastRetryAt = data.lastRetryAt;
        if (data.paymentDate !== undefined) updateData.paymentDate = data.paymentDate;

        const updatedPayment = await prisma.payment.update({
            where: { id },
            data: updateData
        });

        return this.mapToPayment(updatedPayment);
    }

    async markAsPaid(id: string, tenantId: string, data: MarkAsPaid): Promise<Payment | null> {
        const existingPayment = await this.findById(id, tenantId);

        if (!existingPayment) {
            return null;
        }

        const updatedPayment = await prisma.payment.update({
            where: { id },
            data: {
                status: PaymentStatus.MANUAL,
                paymentDate: new Date(),
                markedAsPaidBy: data.markedAsPaidBy,
                markedAsPaidAt: new Date()
            }
        });

        return this.mapToPayment(updatedPayment);
    }

    async cancel(id: string, tenantId: string): Promise<Payment | null> {
        const existingPayment = await this.findById(id, tenantId);

        if (!existingPayment) {
            return null;
        }

        const updatedPayment = await prisma.payment.update({
            where: { id },
            data: {
                status: PaymentStatus.CANCELLED
            }
        });

        return this.mapToPayment(updatedPayment);
    }
}

export default PrismaPaymentRepository;
