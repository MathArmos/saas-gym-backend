import prisma from '../../../../database/prisma';
import { Plan, CreatePlanData, UpdatePlanData } from '../../models/Plan';
import { PlanInterval } from '../../models/enums';

class PrismaPlanRepository {

    private mapToPlan(data: any): Plan {
        return {
            ...data,
            interval: data.interval as PlanInterval
        };
    }

    async create(data: CreatePlanData): Promise<Plan> {
        const plan = await prisma.plan.create({
            data: {
                tenantId: data.tenantId,
                name: data.name,
                description: data.description ?? null,
                priceCents: data.priceCents,
                interval: data.interval,
                trialDays: data.trialDays ?? 0,
                modalityId: data.modalityId
            }
        });

        return this.mapToPlan(plan);
    }

    async findAll(tenantId: string): Promise<Plan[]> {
        const plans = await prisma.plan.findMany({
            where: { tenantId }
        });

        return plans.map(p => this.mapToPlan(p));
    }

    async findById(id: string, tenantId: string): Promise<Plan | null> {
        const plan = await prisma.plan.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return plan ? this.mapToPlan(plan) : null;
    }

    async findByName(name: string, tenantId: string): Promise<Plan | null> {
        const plan = await prisma.plan.findFirst({
            where: {
                name,
                tenantId
            }
        });

        return plan ? this.mapToPlan(plan) : null;
    }

    async findByModalityId(modalityId: string, tenantId: string): Promise<Plan[]> {
        const plans = await prisma.plan.findMany({
            where: {
                modalityId,
                tenantId
            }
        });

        return plans.map(p => this.mapToPlan(p));
    }

    async update(id: string, tenantId: string, data: UpdatePlanData): Promise<Plan | null> {
        const existingPlan = await this.findById(id, tenantId);

        if (!existingPlan) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.priceCents !== undefined) updateData.priceCents = data.priceCents;
        if (data.interval !== undefined) updateData.interval = data.interval;
        if (data.trialDays !== undefined) updateData.trialDays = data.trialDays;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;
        if (data.modalityId !== undefined) updateData.modalityId = data.modalityId;

        const updatedPlan = await prisma.plan.update({
            where: { id },
            data: updateData
        });

        return this.mapToPlan(updatedPlan);
    }

    async archive(id: string, tenantId: string): Promise<Plan | null> {
        return this.update(id, tenantId, { isActive: false });
    }
}

export default PrismaPlanRepository;
