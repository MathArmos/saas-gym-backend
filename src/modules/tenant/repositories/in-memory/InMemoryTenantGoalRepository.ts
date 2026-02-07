import { randomUUID } from 'crypto';
import { TenantGoal, CreateTenantGoal, UpdateTenantGoal } from '../../models/TenantGoal';
import { ITenantGoalRepository } from '../ITenantGoalRepository';

class InMemoryTenantGoalRepository implements ITenantGoalRepository {
    private goals: TenantGoal[] = [];

    async create(data: CreateTenantGoal): Promise<TenantGoal> {
        const goal: TenantGoal = {
            id: randomUUID(),
            tenantId: data.tenantId,
            year: data.year,
            month: data.month,
            revenueCents: data.revenueCents,
            membersCount: data.membersCount ?? null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.goals.push(goal);
        return goal;
    }

    async findAll(tenantId: string): Promise<TenantGoal[]> {
        return this.goals
            .filter(g => g.tenantId === tenantId)
            .sort((a, b) => {
                // Sort by year desc, then month desc
                if (a.year !== b.year) return b.year - a.year;
                return b.month - a.month;
            });
    }

    async findById(id: string, tenantId: string): Promise<TenantGoal | null> {
        return this.goals.find(g => g.id === id && g.tenantId === tenantId) || null;
    }

    async findByYearMonth(tenantId: string, year: number, month: number): Promise<TenantGoal | null> {
        return this.goals.find(
            g => g.tenantId === tenantId && g.year === year && g.month === month
        ) || null;
    }

    async update(id: string, tenantId: string, data: UpdateTenantGoal): Promise<TenantGoal | null> {
        const index = this.goals.findIndex(g => g.id === id && g.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentGoal = this.goals[index]!;
        const updatedGoal: TenantGoal = {
            id: currentGoal.id,
            tenantId: currentGoal.tenantId,
            year: currentGoal.year,
            month: currentGoal.month,
            revenueCents: data.revenueCents ?? currentGoal.revenueCents,
            membersCount: data.membersCount !== undefined ? (data.membersCount ?? null) : currentGoal.membersCount,
            createdAt: currentGoal.createdAt,
            updatedAt: new Date()
        };

        this.goals[index] = updatedGoal;
        return updatedGoal;
    }

    async delete(id: string, tenantId: string): Promise<boolean> {
        const index = this.goals.findIndex(g => g.id === id && g.tenantId === tenantId);

        if (index === -1) {
            return false;
        }

        this.goals.splice(index, 1);
        return true;
    }

    // Utility method for tests
    clear(): void {
        this.goals = [];
    }
}

export default InMemoryTenantGoalRepository;
