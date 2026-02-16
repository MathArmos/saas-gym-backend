import PrismaSaasSubscriptionRepository from "../repositories/prisma/PrismaSaasSubscriptionRepository";
import PrismaTenantRepository from "../repositories/prisma/PrismaTenantRepository";
import PrismaSaasPlanRepository from "../repositories/prisma/PrismaSaasPlanRepository";
import { ISubscriptionGateway, BillingType, BillingCycle } from "../../../shared/integrations/interfaces";
import { SubscriptionStatus, UpdateSaasSubscriptionData, CreateSaasSubscriptionInput, UpdateSaasSubscriptionInput } from "../models";
import { PaymentGatewayError } from "../../../shared/integrations/interfaces";
import { PaymentGatewayErrorHelper } from "../../../shared/integrations/errors/PaymentGatewayErrorsHelper";
import { NotFoundError, ConflictError, BadRequestError } from "../../../shared/errors";
import { idempotencyService } from "../../../shared/utils/idempotency";
import { retryWithBackoff } from "../../../shared/utils/retry";

class SaasSubscriptionService {

    constructor(
        private readonly _subscriptionRepository: PrismaSaasSubscriptionRepository,
        private readonly _tenantRepository: PrismaTenantRepository,
        private readonly _planRepository: PrismaSaasPlanRepository,
        private readonly _subscriptionGateway: ISubscriptionGateway
    ) {}

    async createSubscription(data: CreateSaasSubscriptionInput) {
        // Check idempotency
        if (data.idempotencyKey) {
            const cached = await idempotencyService.check(data.idempotencyKey);
            if (cached) return cached;
        }

        const tenant = await this._tenantRepository.findById(data.tenantId);

        if (!tenant) throw new NotFoundError('Tenant não encontrado');

        if (!tenant.gatewayCustomerId) throw new BadRequestError('Tenant não possui customerId do gateway de pagamento');

        const plan = await this._planRepository.findById(data.planId);

        if (!plan) throw new NotFoundError('Plano não encontrado');

        if (!plan.isActive) throw new BadRequestError('Plano não está ativo');

        const existingSubscription = await this._subscriptionRepository.findByTenantAndPlan(data.tenantId, data.planId);

        if (existingSubscription) throw new ConflictError('Tenant já possui assinatura para este plano');

        const today = new Date();
        const startDate = today.toISOString().split('T')[0]!;

        let gatewaySubscriptionId: string | null = null;
        let finalStatus: SubscriptionStatus = SubscriptionStatus.PENDING;
        let retryCount = 0;

        try {
            const gatewaySubscription = await retryWithBackoff(() =>
                this._subscriptionGateway.createSubscription({
                    customerId: tenant.gatewayCustomerId!,
                    billingType: data.billingType as BillingType,
                    value: plan.priceCents / 100,
                    cycle: plan.interval as BillingCycle,
                    startDate,
                    description: `${plan.name} - ${tenant.name}`
                })
            );

            gatewaySubscriptionId = gatewaySubscription.id;
            finalStatus = SubscriptionStatus.ACTIVE;
        } catch (error: any) {
            console.error('Erro ao criar assinatura no gateway após retry:', error);
            finalStatus = SubscriptionStatus.GATEWAY_PENDING;
            retryCount = 3;
        }

        const subscription = await this._subscriptionRepository.create({
            tenantId: data.tenantId,
            planId: data.planId,
            startDate: today,
            gatewaySubscriptionId,
            status: finalStatus,
            retryCount,
            lastRetryAt: retryCount > 0 ? new Date() : null,
            idempotencyKey: data.idempotencyKey ?? null
        });

        // Save to idempotency cache
        if (data.idempotencyKey) {
            await idempotencyService.save(data.idempotencyKey, subscription);
        }

        console.log(`[SECURITY] Subscription created: ${subscription.id} for tenant ${data.tenantId}, status: ${finalStatus}`);

        return subscription;
    }

    async getAllSubscriptions() {
        return this._subscriptionRepository.findAll();
    }

    async getSubscriptionById(id: string) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) throw new NotFoundError('Assinatura não encontrada');
        return subscription;
    }

    async getSubscriptionsByTenantId(tenantId: string) {
        return this._subscriptionRepository.findByTenantId(tenantId);
    }

    async updateSubscription(id: string, data: UpdateSaasSubscriptionInput) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) throw new NotFoundError('Assinatura não encontrada');
        if (!subscription.gatewaySubscriptionId) return subscription;

        let updateData: UpdateSaasSubscriptionData = {};

        try {
            const gatewaySubscription = await retryWithBackoff(() =>
                this._subscriptionGateway.getSubscription(subscription.gatewaySubscriptionId!)
            );

            if (!gatewaySubscription) {
                // Subscription não encontrada no gateway, considerar cancelada
                updateData.status = SubscriptionStatus.CANCELLED;
                updateData.endDate = new Date();
            } else {
                switch (gatewaySubscription.status.toUpperCase()) {
                    case 'ACTIVE':
                        updateData.status = SubscriptionStatus.ACTIVE;
                        break;
                    case 'INACTIVE':
                        updateData.status = SubscriptionStatus.SUSPENDED;
                        break;
                    case 'EXPIRED':
                        updateData.status = SubscriptionStatus.CANCELLED;
                        break;
                    default:
                        console.warn(`Status de assinatura desconhecido do gateway: ${gatewaySubscription.status}`);
                }
            }

        } catch (error: any) {
            if (error instanceof PaymentGatewayError) {
                // Se for NotFound, consideramos cancelada
                if (error instanceof (await import("../../../shared/integrations/interfaces")).PaymentGatewayNotFoundError) {
                    updateData.status = SubscriptionStatus.CANCELLED;
                    updateData.endDate = new Date();
                } else {
                    throw PaymentGatewayErrorHelper.mapToDomainError(error, 'Assinatura');
                }
            } else {
                throw error;
            }
        }

        if (Object.keys(updateData).length > 0) {
            console.log(`[SECURITY] Subscription updated: ${id}, new status: ${updateData.status || 'unchanged'}`);
            return this._subscriptionRepository.update(id, updateData);
        }

        return subscription;
    }

    async cancelSubscription(id: string) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) throw new NotFoundError('Assinatura não encontrada');
        if (subscription.status === SubscriptionStatus.CANCELLED) throw new ConflictError('Assinatura já está cancelada');

        try {
            if (subscription.gatewaySubscriptionId) {
                await retryWithBackoff(() =>
                    this._subscriptionGateway.cancelSubscription(subscription.gatewaySubscriptionId!)
                );
            }
        } catch (error: any) {
            if (error instanceof PaymentGatewayError) {
                throw PaymentGatewayErrorHelper.mapToDomainError(error, 'Cancelamento de assinatura');
            }
            throw error;
        }

        const result = await this._subscriptionRepository.update(id, {
            status: SubscriptionStatus.CANCELLED,
            endDate: new Date()
        });

        console.log(`[SECURITY] Subscription cancelled: ${id} for tenant ${subscription.tenantId}`);

        return result;
    }
}

export default SaasSubscriptionService;
