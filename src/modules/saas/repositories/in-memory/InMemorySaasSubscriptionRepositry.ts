import { randomUUID } from 'crypto';
import { Subscription, CreateSaasSubscriptionData, UpdateSaasSubscriptionData, SubscriptionStatus } from '../../models';
import { ForbiddenError } from '../../../../shared/errors';

class InMemorySaasSubscriptionRepository {
    private subscriptions: Subscription[] = [];

    async create(data: CreateSaasSubscriptionData): Promise<Subscription> {
        const subscription: Subscription = {
            id: randomUUID(),
            tenantId: data.tenantId,
            planId: data.planId,
            status: data.status ?? SubscriptionStatus.PENDING,
            startDate: data.startDate ?? new Date(),
            endDate: data.endDate ?? null,
            gatewaySubscriptionId: data.gatewaySubscriptionId ?? null,
            idempotencyKey: data.idempotencyKey ?? null,
            retryCount: data.retryCount ?? 0,
            lastRetryAt: data.lastRetryAt ?? null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.subscriptions.push(subscription);
        return subscription;
    }

    async findAll(): Promise<Subscription[]> {
        return this.subscriptions;
    }

    async findById(id: string): Promise<Subscription | null> {
        return this.subscriptions.find(item => item.id === id) || null;
    }

    async findByTenantId(tenantId: string): Promise<Subscription[]> {
        return this.subscriptions.filter(item => item.tenantId === tenantId);
    }

    async findByTenantAndPlan(tenantId: string, planId: string): Promise<Subscription | null> {
        return this.subscriptions.find(
            item => item.tenantId === tenantId && item.planId === planId
        ) || null;
    }

    async findByGatewaySubscriptionId(gatewaySubscriptionId: string): Promise<Subscription | null> {
        return this.subscriptions.find(item => item.gatewaySubscriptionId === gatewaySubscriptionId) || null;
    }

    async update(id: string, data: UpdateSaasSubscriptionData): Promise<Subscription | null> {
        const index = this.subscriptions.findIndex(item => item.id === id);
        if (index === -1) return null;

        const current = this.subscriptions[index]!;

        // Validar se está tentando alterar tenantId (imutável)
        const dataWithTenantId = data as any;
        if (dataWithTenantId.tenantId && dataWithTenantId.tenantId !== current.tenantId) {
            console.error('[SECURITY] Attempt to change subscription tenant', {
                subscriptionId: id,
                currentTenantId: current.tenantId,
                attemptedTenantId: dataWithTenantId.tenantId,
                timestamp: new Date().toISOString()
            });
            throw new ForbiddenError('Cannot change subscription tenant');
        }

        const updated: Subscription = {
            id: current.id,
            tenantId: current.tenantId,
            planId: current.planId,
            status: data.status ?? current.status,
            startDate: current.startDate,
            endDate: data.endDate !== undefined ? data.endDate : current.endDate,
            gatewaySubscriptionId: data.gatewaySubscriptionId !== undefined ? data.gatewaySubscriptionId : current.gatewaySubscriptionId,
            idempotencyKey: current.idempotencyKey,
            retryCount: current.retryCount,
            lastRetryAt: current.lastRetryAt,
            createdAt: current.createdAt,
            updatedAt: new Date()
        };

        this.subscriptions[index] = updated;
        return updated;
    }

    async delete(id: string): Promise<boolean> {
        const index = this.subscriptions.findIndex(item => item.id === id);
        if (index === -1) return false;

        const subscription = this.subscriptions[index]!;
        console.log('[SECURITY] Deleting subscription', {
            subscriptionId: id,
            tenantId: subscription.tenantId,
            timestamp: new Date().toISOString()
        });

        this.subscriptions.splice(index, 1);
        return true;
    }
}

export default InMemorySaasSubscriptionRepository;