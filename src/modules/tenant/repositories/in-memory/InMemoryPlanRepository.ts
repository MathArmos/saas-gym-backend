import { randomUUID } from 'crypto';
import { Plan, CreatePlanData, UpdatePlanData } from '../../models/Plan';
import { PlanInterval } from '../../models/enums';

class InMemoryPlanRepository {
    private plans: Plan[] = [];

    async create(data: CreatePlanData): Promise<Plan> {
        const plan: Plan = {
            id: randomUUID(),
            tenantId: data.tenantId,
            name: data.name,
            description: data.description || null,
            priceCents: data.priceCents,
            interval: data.interval,
            trialDays: data.trialDays || 0,
            isActive: true,
            modalityId: data.modalityId,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.plans.push(plan);
        return plan;
    }

    async findAll(tenantId: string): Promise<Plan[]> {
        return this.plans.filter(p => p.tenantId === tenantId);
    }

    async findById(id: string, tenantId: string): Promise<Plan | null> {
        return this.plans.find(p => p.id === id && p.tenantId === tenantId) || null;
    }

    async findByName(name: string, tenantId: string): Promise<Plan | null> {
        return this.plans.find(p => p.name === name && p.tenantId === tenantId) || null;
    }

    async findByModalityId(modalityId: string, tenantId: string): Promise<Plan[]> {
        return this.plans.filter(p => p.modalityId === modalityId && p.tenantId === tenantId);
    }

    async update(id: string, tenantId: string, data: UpdatePlanData): Promise<Plan | null> {
        const index = this.plans.findIndex(p => p.id === id && p.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const currentPlan = this.plans[index]!;
        const updatedPlan: Plan = {
            ...currentPlan,
            name: data.name ?? currentPlan.name,
            description: data.description !== undefined ? data.description : currentPlan.description,
            priceCents: data.priceCents ?? currentPlan.priceCents,
            interval: data.interval ?? currentPlan.interval,
            trialDays: data.trialDays ?? currentPlan.trialDays,
            isActive: data.isActive ?? currentPlan.isActive,
            modalityId: data.modalityId ?? currentPlan.modalityId,
            updatedAt: new Date()
        };

        this.plans[index] = updatedPlan;
        return updatedPlan;
    }

    async archive(id: string, tenantId: string): Promise<Plan | null> {
        return this.update(id, tenantId, { isActive: false });
    }

    // Utility method for tests
    clear(): void {
        this.plans = [];
    }
}

export default InMemoryPlanRepository;
