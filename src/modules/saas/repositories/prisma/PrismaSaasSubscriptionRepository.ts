import { Prisma } from '@prisma/client';
import prisma from '../../../../database/prisma';
import { Subscription, CreateSaasSubscriptionData } from '../../models';

class PrismaSaasSubscriptionRepository {

    async create(data: CreateSaasSubscriptionData): Promise<Subscription> {
        const subscription = await prisma.subscription.create({
            data: {
                tenantId: data.tenantId,
                planId: data.planId,
                status: data.status,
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
        await prisma.subscription.delete({
            where: { id }
        });
    }
}

export default PrismaSaasSubscriptionRepository;
