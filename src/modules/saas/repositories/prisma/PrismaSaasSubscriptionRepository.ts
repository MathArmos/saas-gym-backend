import { Prisma } from '@prisma/client';
import prisma from '../../../../database/prisma';
import { Subscription, CreateSaasSubscriptionData, UpdateSaasSubscriptionData } from '../../models';

class PrismaSaasSubscriptionRepository {

    async create(data: CreateSaasSubscriptionData): Promise<Subscription> {
        const subscription = await prisma.subscription.create({
            data: {
                tenantId: data.tenantId,
                planId: data.planId,
                startDate: data.startDate ?? new Date(),
                endDate: data.endDate ?? null,
                gatewaySubscriptionId: data.gatewaySubscriptionId ?? null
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

    async update(id: string, data: UpdateSaasSubscriptionData): Promise<Subscription | null> {
        const existingSubscription = await prisma.subscription.findUnique({
            where: { id }
        });

        if (!existingSubscription) {
            return null;
        }

        const updateData: Prisma.SubscriptionUpdateInput = {};

        if (data.status !== undefined) {
            updateData.status = data.status;
        }

        if (data.planId !== undefined) {
            updateData.plan = {
            connect: { id: data.planId }
            };
        }

        if (data.startDate !== undefined) {
            updateData.startDate = data.startDate;
        }

        if (data.endDate !== undefined) {
            updateData.endDate = data.endDate;
        }

        if (data.gatewaySubscriptionId !== undefined) {
            updateData.gatewaySubscriptionId = data.gatewaySubscriptionId;
        }

        const updatedSubscription = await prisma.subscription.update({
            where: { id },
            data: updateData
        });

        return {
            ...updatedSubscription,
            status: updatedSubscription.status
        };
}


    async delete(id: string): Promise<boolean> {
        
        const existingSubscription = await prisma.subscription.findUnique({
            where: { id }
        });

        if (!existingSubscription) {
            return false;
        }

        await prisma.subscription.delete({
            where: { id }
        });

        return true;
    }
}

export default PrismaSaasSubscriptionRepository;
