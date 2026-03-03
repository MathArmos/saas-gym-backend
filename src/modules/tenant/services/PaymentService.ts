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

const MAX_GATEWAY_RETRIES = 10;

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

        // Create initial payment using repository
        const payment = await this._paymentRepository.create({
            tenantId: data.tenantId,
            memberId: data.memberId,
            amountCents: data.amountCents,
            dueDate: dueDate,
            ...(data.description !== undefined && { description: data.description }),
            ...(data.idempotencyKey !== undefined && { idempotencyKey: data.idempotencyKey })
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

        // Update payment with gateway information using repository
        const result = await this._paymentRepository.update(payment.id, data.tenantId, {
            gatewayPaymentId,
            gatewayInvoiceUrl,
            status: finalStatus as any,
            retryCount,
            lastRetryAt: retryCount > 0 ? new Date() : null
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

        // Cannot cancel refunded payments
        if (existingPayment.status === PaymentStatus.REFUNDED) {
            throw new ConflictError('Nao e possivel cancelar um pagamento ja estornado');
        }

        const cancelledPayment = await this._paymentRepository.cancel(id, tenantId);

        if (!cancelledPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        // Sync cancellation with gateway (graceful degradation)
        if (cancelledPayment.gatewayPaymentId && this._paymentGateway) {
            try {
                await this._paymentGateway.cancelPayment(cancelledPayment.gatewayPaymentId);
            } catch (error: any) {
                console.error('[PaymentService] Error cancelling payment on gateway:', {
                    paymentId: id,
                    gatewayPaymentId: cancelledPayment.gatewayPaymentId,
                    tenantId,
                    error: error.message
                });
            }
        }

        return cancelledPayment;
    }

    async getGatewayPendingPayments(tenantId: string): Promise<Payment[]> {
        return this._paymentRepository.findGatewayPending(tenantId);
    }

    async retryGatewayCreation(id: string, tenantId: string): Promise<void> {
        const payment = await this._paymentRepository.findById(id, tenantId);

        if (!payment || payment.status !== PaymentStatus.GATEWAY_PENDING) {
            return;
        }

        if (!this._memberRepository || !this._gatewayConfigRepository) {
            return;
        }

        const member = await this._memberRepository.findById(payment.memberId, tenantId);

        if (!member?.gatewayCustomerId) {
            return;
        }

        const gatewayConfig = await this._gatewayConfigRepository.findByTenantId(tenantId);

        if (!gatewayConfig || !gatewayConfig.isActive) {
            return;
        }

        const gateway = this._paymentGateway ?? PaymentGatewayFactory.createPaymentOperations({
            provider: gatewayConfig.provider,
            apiKey: gatewayConfig.apiKey,
            environment: gatewayConfig.environment
        });

        try {
            const paymentData: CreatePaymentData = {
                customerId: member.gatewayCustomerId,
                billingType: this.mapPaymentMethodToBillingType(member.paymentMethod),
                value: payment.amountCents / 100,
                dueDate: payment.dueDate.toISOString().split('T')[0]!
            };

            if (payment.description) {
                paymentData.description = payment.description;
            }

            const gatewayResponse = await retryWithBackoff(() => gateway.createPayment(paymentData));

            await this._paymentRepository.update(id, tenantId, {
                gatewayPaymentId: gatewayResponse.id,
                gatewayInvoiceUrl: gatewayResponse.invoiceUrl,
                status: PaymentStatus.PENDING
            });
        } catch (error) {
            const newRetryCount = payment.retryCount + 1;
            const newStatus = newRetryCount >= MAX_GATEWAY_RETRIES
                ? PaymentStatus.GATEWAY_FAILED
                : PaymentStatus.GATEWAY_PENDING;

            await this._paymentRepository.update(id, tenantId, {
                retryCount: newRetryCount,
                lastRetryAt: new Date(),
                status: newStatus
            });
        }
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

    private mapGatewayStatusToLocal(gatewayStatus: string): PaymentStatus | null {
        const mapping: Record<string, PaymentStatus> = {
            'PENDING': PaymentStatus.PENDING,
            'RECEIVED': PaymentStatus.CONFIRMED,
            'CONFIRMED': PaymentStatus.CONFIRMED,
            'OVERDUE': PaymentStatus.OVERDUE,
            'REFUNDED': PaymentStatus.REFUNDED,
            'DELETED': PaymentStatus.CANCELLED,
            'RECEIVED_IN_CASH': PaymentStatus.MANUAL,
        };
        return mapping[gatewayStatus] ?? null;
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

        const localStatus = this.mapGatewayStatusToLocal(gatewayData.status);

        const updateData: UpdatePayment = {};

        if (gatewayData.value) {
            updateData.amountCents = Math.round(gatewayData.value * 100);
        }
        if (localStatus) {
            updateData.status = localStatus;
        }
        if (gatewayData.paymentDate && localStatus === PaymentStatus.CONFIRMED) {
            updateData.paymentDate = new Date(gatewayData.paymentDate);
        }

        const updatedPayment = await this._paymentRepository.update(id, tenantId, updateData);

        if (!updatedPayment) {
            throw new NotFoundError('Pagamento nao encontrado');
        }

        return updatedPayment;
    }
}

export default PaymentService;
