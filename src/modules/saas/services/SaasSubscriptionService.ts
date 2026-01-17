import { ICreateSaasSubscription, IUpdateSaasSubscription } from "../controllers/schemas/SaasSubscriptionSchema";
import InMemorySaasSubscriptionRepository from "../repositories/in-memory/InMemorySaasSubscriptionRepositry";
import InMemoryTenantRepository from "../repositories/in-memory/InMemoryTenantRepository";
import InMemorySaasPlanRepository from "../repositories/in-memory/InMemorySaasPlanRepository";
import { ISubscriptionGateway, BillingType, BillingCycle } from "../../../shared/integrations/interfaces";
import { SubscriptionStatus, UpdateSaasSubscriptionData } from "../models";

class SaasSubscriptionService {

    constructor(
        private readonly _subscriptionRepository: InMemorySaasSubscriptionRepository,
        private readonly _tenantRepository: InMemoryTenantRepository,
        private readonly _planRepository: InMemorySaasPlanRepository,
        private readonly _subscriptionGateway: ISubscriptionGateway
    ) {}

    async createSubscription(data: ICreateSaasSubscription) {

        const tenant = await this._tenantRepository.findById(data.tenantId);
        if (!tenant) {
            throw new Error('Tenant não encontrado');
        }

        if (!tenant.gatewayCustomerId) {
            throw new Error('Tenant não possui customerId do gateway de pagamento');
        }

        const plan = await this._planRepository.findById(data.planId);
        if (!plan) {
            throw new Error('Plano não encontrado');
        }

        if (!plan.isActive) {
            throw new Error('Plano não está ativo');
        }

        const existingSubscription = await this._subscriptionRepository.findByTenantAndPlan(
            data.tenantId,
            data.planId
        );
        if (existingSubscription) {
            throw new Error('Tenant já possui assinatura para este plano');
        }

        const today = new Date();
        const startDate = today.toISOString().split('T')[0]!;

        const gatewaySubscription = await this._subscriptionGateway.createSubscription({
            customerId: tenant.gatewayCustomerId,
            billingType: data.billingType as BillingType,
            value: plan.priceCents / 100,
            cycle: plan.interval as BillingCycle,
            startDate,
            description: `${plan.name} - ${tenant.name}`
        });

        const subscription = await this._subscriptionRepository.create({
            tenantId: data.tenantId,
            planId: data.planId,
            startDate: today,
            gatewaySubscriptionId: gatewaySubscription.id
        });

        return subscription;
    }

    async getAllSubscriptions() {
        return this._subscriptionRepository.findAll();
    }

    async getSubscriptionById(id: string) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) {
            throw new Error('Assinatura não encontrada');
        }
        return subscription;
    }

    async getSubscriptionsByTenantId(tenantId: string) {
        return this._subscriptionRepository.findByTenantId(tenantId);
    }

    async updateSubscription(id: string, data: IUpdateSaasSubscription) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) {
            throw new Error('Assinatura não encontrada');
        }

        const updateData: UpdateSaasSubscriptionData = {};
        if (data.status !== undefined) updateData.status = data.status;

        const updated = await this._subscriptionRepository.update(id, updateData);

        return updated;
    }

    async cancelSubscription(id: string) {
        const subscription = await this._subscriptionRepository.findById(id);
        if (!subscription) {
            throw new Error('Assinatura não encontrada');
        }

        if (subscription.status === SubscriptionStatus.CANCELLED) {
            throw new Error('Assinatura já está cancelada');
        }

        if (subscription.gatewaySubscriptionId) {
            await this._subscriptionGateway.cancelSubscription(subscription.gatewaySubscriptionId);
        }

        const cancelled = await this._subscriptionRepository.update(id, {
            status: SubscriptionStatus.CANCELLED,
            endDate: new Date()
        });

        return cancelled;
    }
}

export default SaasSubscriptionService;