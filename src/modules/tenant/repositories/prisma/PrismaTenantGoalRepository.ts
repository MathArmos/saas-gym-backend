import prisma from '../../../../database/prisma';
import { TenantGoal, CreateTenantGoal, UpdateTenantGoal } from '../../models/TenantGoal';
import { ITenantGoalRepository } from '../ITenantGoalRepository';

class PrismaTenantGoalRepository implements ITenantGoalRepository {

    private mapToTenantGoal(data: any): TenantGoal {
        return {
            id: data.id,
            tenantId: data.tenantId,
            year: data.year,
            month: data.month,
            revenueCents: data.revenueCents,
            membersCount: data.membersCount,
            createdAt: data.createdAt,
            updatedAt: data.updatedAt
        };
    }

    async create(data: CreateTenantGoal): Promise<TenantGoal> {
        const goal = await prisma.tenantGoal.create({
            data: {
                tenantId: data.tenantId,
                year: data.year,
                month: data.month,
                revenueCents: data.revenueCents,
                membersCount: data.membersCount ?? null
            }
        });

        return this.mapToTenantGoal(goal);
    }

    async findAll(tenantId: string): Promise<TenantGoal[]> {
        const goals = await prisma.tenantGoal.findMany({
            where: { tenantId },
            orderBy: [
                { year: 'desc' },
                { month: 'desc' }
            ]
        });

        return goals.map(g => this.mapToTenantGoal(g));
    }

    async findById(id: string, tenantId: string): Promise<TenantGoal | null> {
        const goal = await prisma.tenantGoal.findFirst({
            where: {
                id,
                tenantId
            }
        });

        return goal ? this.mapToTenantGoal(goal) : null;
    }

    async findByYearMonth(tenantId: string, year: number, month: number): Promise<TenantGoal | null> {
        const goal = await prisma.tenantGoal.findFirst({
            where: {
                tenantId,
                year,
                month
            }
        });

        return goal ? this.mapToTenantGoal(goal) : null;
    }

    async update(id: string, tenantId: string, data: UpdateTenantGoal): Promise<TenantGoal | null> {
        const existingGoal = await this.findById(id, tenantId);

        if (!existingGoal) {
            return null;
        }

        const updateData: Record<string, unknown> = {};
        if (data.revenueCents !== undefined) updateData.revenueCents = data.revenueCents;
        if (data.membersCount !== undefined) updateData.membersCount = data.membersCount;

        const updatedGoal = await prisma.tenantGoal.update({
            where: { id },
            data: updateData
        });

        return this.mapToTenantGoal(updatedGoal);
    }

    async delete(id: string, tenantId: string): Promise<boolean> {
        const existingGoal = await this.findById(id, tenantId);

        if (!existingGoal) {
            return false;
        }

        await prisma.tenantGoal.delete({
            where: { id }
        });

        return true;
    }
}

export default PrismaTenantGoalRepository;
