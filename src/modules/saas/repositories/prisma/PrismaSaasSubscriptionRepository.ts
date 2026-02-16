import { Prisma, SubscriptionStatus } from '@prisma/client';
import prisma from '../../../../database/prisma';
import { Subscription, CreateSaasSubscriptionData } from '../../models';
import { NotFoundError, ForbiddenError } from '../../../../shared/errors';

class PrismaSaasSubscriptionRepository {

    async create(data: CreateSaasSubscriptionData): Promise<Subscription> {
        // Convert status to Prisma enum type
        const statusValue = data.status ? (data.status as unknown as SubscriptionStatus) : SubscriptionStatus.PENDING;

        const subscription = await prisma.subscription.create({
            data: {
                tenantId: data.tenantId,
                planId: data.planId,
                status: statusValue,
                startDate: data.startDate ?? new Date(),
                endDate: data.endDate ?? null,
                gatewaySubscriptionId: data.gatewaySubscriptionId ?? null,
                idempotencyKey: data.idempotencyKey ?? null,
                retryCount: data.retryCount ?? 0,
                lastRetryAt: data.lastRetryAt ?? null
            }
        });

        return {
            ...subscription,
            status: subscription.status
        };
    }

    async findAll(): Promise<Subscription[]> {
        
        const subscriptions = await prisma.subscription.findMany();

        return subscriptions.map(sub => ({
            ...sub,
            status: sub.status
        }));
    }

    async findById(id: string): Promise<Subscription | null> {
        
        const subscription = await prisma.subscription.findUnique({
            where: { id }
        });

        if (!subscription) return null;

        return {
            ...subscription,
            status: subscription.status 
        };
    }

    async findByTenantId(tenantId: string): Promise<Subscription[]> {
        
        const subscriptions = await prisma.subscription.findMany({
            where: { tenantId }
        });

        return subscriptions.map(sub => ({
            ...sub,
            status: sub.status
        }));
    }

    async findByTenantAndPlan(tenantId: string, planId: string): Promise<Subscription | null> {
        
        const subscription = await prisma.subscription.findUnique({
            where: {
                tenantId_planId: {
                    tenantId,
                    planId
                }
            }
        });

        if (!subscription) return null;

        return {
            ...subscription,
            status: subscription.status 
        };
    }

    async findByGatewaySubscriptionId(gatewaySubscriptionId: string): Promise<Subscription | null> {
        
        const subscription = await prisma.subscription.findFirst({
            where: { gatewaySubscriptionId }
        });

        if (!subscription) return null;

        return {
            ...subscription,
            status: subscription.status 
        };
    }

    async update(id: string, data: Prisma.SubscriptionUpdateInput): Promise<Subscription> {
        // Buscar subscription existente para validar tenant immutability
        const existing = await prisma.subscription.findUnique({
            where: { id },
            select: { id: true, tenantId: true }
        });

        if (!existing) {
            throw new NotFoundError('Subscription not found');
        }

        // Validar se está tentando alterar tenantId (imutável)
        // Prisma pode passar tenantId via UncheckedUpdateInput
        const dataWithTenantId = data as any;
        if (dataWithTenantId.tenantId && dataWithTenantId.tenantId !== existing.tenantId) {
            console.error('[SECURITY] Attempt to change subscription tenant', {
                subscriptionId: id,
                currentTenantId: existing.tenantId,
                attemptedTenantId: dataWithTenantId.tenantId,
                timestamp: new Date().toISOString()
            });
            throw new ForbiddenError('Cannot change subscription tenant');
        }

        const updatedSubscription = await prisma.subscription.update({
            where: { id },
            data
        });

        return {
            ...updatedSubscription,
            status: updatedSubscription.status
        };
    }

    async delete(id: string): Promise<void> {
        // Buscar subscription antes de deletar para logging
        const subscription = await prisma.subscription.findUnique({
            where: { id },
            select: { id: true, tenantId: true }
        });

        if (!subscription) {
            throw new NotFoundError('Subscription not found');
        }

        console.log('[SECURITY] Deleting subscription', {
            subscriptionId: id,
            tenantId: subscription.tenantId,
            timestamp: new Date().toISOString()
        });

        await prisma.subscription.delete({
            where: { id }
        });
    }
}

export default PrismaSaasSubscriptionRepository;
