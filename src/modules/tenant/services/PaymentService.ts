import { Payment, CreatePayment, UpdatePayment, MarkAsPaid } from '../models/Payment';
import { PaymentStatus, PaymentMethod } from '../models/enums';
import { IPaymentRepository, PaymentFilters } from '../repositories/IPaymentRepository';
import { IGatewayConfigRepository } from '../repositories/IGatewayConfigRepository';
import {
    IPaymentGatewayOperations,
    CreatePaymentData,
    BillingType
} from '../../../shared/integrations/interfaces';
import PaymentGatewayFactory from '../../../shared/integrations/gateways/PaymentGatewayFactory';
import { NotFoundError, ConflictError, ValidationError } from '../../../shared/errors';
import { idempotencyService } from '../../../shared/utils/idempotency';
import { retryWithBackoff } from '../../../shared/utils/retry';
import prisma from '../../../database/prisma';

// Interface for member repository
interface IMemberRepository {
    findById(id: string, tenantId: string): Promise<{
        id: string;
        gatewayCustomerId?: string | null;
        paymentMethod: PaymentMethod;
    } | null>;
}

class PaymentService {

    constructor(
        private readonly _paymentRepository: IPaymentRepository,
        private readonly _memberRepository?: IMemberRepository,
        private readonly _gatewayConfigRepository?: IGatewayConfigRepository,
        private readonly _paymentGateway?: IPaymentGatewayOperations
    ) { }

    private mapPaymentMethodToBillingType(paymentMethod: PaymentMethod): BillingType {
        const mapping: Record<PaymentMethod, BillingType> = {
            [PaymentMethod.PIX]: 'PIX',
            [PaymentMethod.CREDIT_CARD]: 'CREDIT_CARD',
            [PaymentMethod.BOLETO]: 'BOLETO',
            [PaymentMethod.DEBIT_ACCOUNT]: 'DEBIT'
        };
        return mapping[paymentMethod];
    }

    async createPayment(data: CreatePayment): Promise<Payment> {
        if (data.idempotencyKey) {
            const cached = await idempotencyService.check(data.idempotencyKey);
            if (cached) return cached;
        }

        if (data.amountCents <= 0) {
            throw new ValidationError('Valor deve ser maior que zero');
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(data.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        if (dueDate < today) {
            throw new ValidationError('Data de vencimento nao pode ser no passado');
        }

        let member: { id: string; gatewayCustomerId?: string | null; paymentMethod: PaymentMethod } | null = null;
        if (this._memberRepository) {
            member = await this._memberRepository.findById(data.memberId, data.tenantId);
            if (!member) {
                throw new NotFoundError('Membro nao encontrado');
            }
        }

        const result = await prisma.$transaction(async (tx) => {
            const payment = await tx.payment.create({
                data: {
                    tenantId: data.tenantId,
                    memberId: data.memberId,
                    amountCents: data.amountCents,
                    dueDate: dueDate,
                    description: data.description || null,
                    status: PaymentStatus.PENDING,
                    retryCount: 0
                }
            });

            let gatewayPaymentId: string | null = null;
            let gatewayInvoiceUrl: string | null = null;
            let finalStatus: string = PaymentStatus.PENDING;
            let retryCount = 0;

            if (member?.gatewayCustomerId && this._gatewayConfigRepository) {
                const gatewayConfig = await this._gatewayConfigRepository.findByTenantId(data.tenantId);

                if (gatewayConfig && gatewayConfig.isActive) {
                    try {
                        const gateway = PaymentGatewayFactory.createPaymentOperations({
                            provider: gatewayConfig.provider,
                            apiKey: gatewayConfig.apiKey,
                            environment: gatewayConfig.environment
                        });

                        const paymentData: CreatePaymentData = {
                            customerId: member.gatewayCustomerId,
                            billingType: this.mapPaymentMethodToBillingType(member.paymentMethod),
                            value: data.amountCents / 100,
                            dueDate: dueDate.toISOString().split('T')[0]!
                        };

                        if (data.description) {
                            paymentData.description = data.description;
                        }

                        const gatewayResponse = await retryWithBackoff(
                            () => gateway.createPayment(paymentData)
                        );

                        gatewayPaymentId = gatewayResponse.id;
                        gatewayInvoiceUrl = gatewayResponse.invoiceUrl;
                    } catch (error) {
                        console.error('Erro ao criar pagamento no gateway apos retry:', error);
                        finalStatus = PaymentStatus.GATEWAY_PENDING;
                        retryCount = 3;
                    }
                }
            }

            return await tx.payment.update({
                where: { id: payment.id },
                data: {
                    gatewayPaymentId,
                    gatewayInvoiceUrl,
                    status: finalStatus as any,
                    retryCount,
                    lastRetryAt: retryCount > 0 ? new Date() : null,
                    ...(data.idempotencyKey && { idempotencyKey: data.idempotencyKey })
                }
            });
        });

        if (data.idempotencyKey) {
            await idempotencyService.save(data.idempotencyKey, result);
        }

        return result as Payment;
    }

    async getAllPayments(tenantId: string, filters?: PaymentFilters): Promise<Payment[]> {
        return this._paymentRepository.findAll(tenantId, filters);
    }

    async getPaymentById(id: string, tenantId: string): Promise<Payment> {
        const payment = await this._paymentRepository.findById(id, tenantId);

        if (!payment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return payment;
    }

    async getPaymentsByMemberId(memberId: string, tenantId: string): Promise<Payment[]> {
        return this._paymentRepository.findByMemberId(memberId, tenantId);
    }

    async updatePayment(id: string, tenantId: string, data: UpdatePayment): Promise<Payment> {
        const existingPayment = await this._paymentRepository.findById(id, tenantId);

        if (!existingPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        // Cannot update cancelled or paid payments
        if (existingPayment.status === PaymentStatus.CANCELLED) {
            throw new ConflictError('Nao e possivel alterar um pagamento cancelado');
        }

        if (existingPayment.status === PaymentStatus.CONFIRMED || existingPayment.status === PaymentStatus.MANUAL) {
            throw new ConflictError('Nao e possivel alterar um pagamento ja confirmado');
        }

        // Validate amountCents if provided
        if (data.amountCents !== undefined && data.amountCents <= 0) {
            throw new ValidationError('Valor deve ser maior que zero');
        }

        const updatedPayment = await this._paymentRepository.update(id, tenantId, data);

        if (!updatedPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return updatedPayment;
    }

    async markAsPaid(id: string, tenantId: string, data: MarkAsPaid): Promise<Payment> {
        const existingPayment = await this._paymentRepository.findById(id, tenantId);

        if (!existingPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        // Cannot mark cancelled payments as paid
        if (existingPayment.status === PaymentStatus.CANCELLED) {
            throw new ConflictError('Nao e possivel marcar um pagamento cancelado como pago');
        }

        // Already paid
        if (existingPayment.status === PaymentStatus.CONFIRMED || existingPayment.status === PaymentStatus.MANUAL) {
            throw new ConflictError('Pagamento ja esta confirmado');
        }

        // If payment has gatewayPaymentId, sync with Asaas
        if (existingPayment.gatewayPaymentId && this._paymentGateway) {
            try {
                await this._paymentGateway.receivePaymentManual(
                    existingPayment.gatewayPaymentId,
                    new Date().toISOString().split('T')[0]!,
                    existingPayment.amountCents / 100
                );
            } catch (error: any) {
                console.error('Error syncing manual payment with Asaas:', error);
                // Continue with local update even if gateway sync fails
            }
        }

        const updatedPayment = await this._paymentRepository.markAsPaid(id, tenantId, data);

        if (!updatedPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return updatedPayment;
    }

    async cancelPayment(id: string, tenantId: string): Promise<Payment> {
        const existingPayment = await this._paymentRepository.findById(id, tenantId);

        if (!existingPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        if (existingPayment.status === PaymentStatus.CANCELLED) {
            throw new ConflictError('Pagamento ja esta cancelado');
        }

        // Cannot cancel confirmed payments
        if (existingPayment.status === PaymentStatus.CONFIRMED || existingPayment.status === PaymentStatus.MANUAL) {
            throw new ConflictError('Nao e possivel cancelar um pagamento ja confirmado');
        }

        const cancelledPayment = await this._paymentRepository.cancel(id, tenantId);

        if (!cancelledPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return cancelledPayment;
    }

    async resendNotification(id: string, tenantId: string): Promise<boolean> {
        const payment = await this._paymentRepository.findById(id, tenantId);

        if (!payment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        if (!payment.gatewayPaymentId) {
            throw new ValidationError('Pagamento nao possui ID do gateway');
        }

        if (!this._paymentGateway) {
            throw new ValidationError('Gateway de pagamento nao configurado');
        }

        return this._paymentGateway.resendPaymentNotification(payment.gatewayPaymentId);
    }

    async verifyPaymentStatus(id: string, tenantId: string): Promise<Payment> {
        const payment = await this._paymentRepository.findById(id, tenantId);

        if (!payment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        if (!payment.gatewayPaymentId) {
            throw new ValidationError('Pagamento ainda nao foi criado no gateway');
        }

        if (!this._paymentGateway) {
            throw new ValidationError('Gateway de pagamento nao configurado');
        }

        const gatewayData = await this._paymentGateway.getPayment(payment.gatewayPaymentId);
        
        if (!gatewayData) {
            throw new NotFoundError('Pagamento nao encontrado no gateway');
        }

        const updatedPayment = await this._paymentRepository.update(id, tenantId, {
            amountCents: gatewayData.value ? Math.round(gatewayData.value * 100) : undefined
        } as UpdatePayment);

        if (!updatedPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return updatedPayment;
    }
}

export default PaymentService;
