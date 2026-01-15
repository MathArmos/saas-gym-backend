import { SaasPlan, CreateSaasPlanData } from "../../models";
import { randomUUID } from "crypto";

class InMemorySaasPlanRepository {
  private saasPlans: SaasPlan[] = [];

  async create(data: CreateSaasPlanData): Promise<SaasPlan> {
    const saasPlan: SaasPlan = {
      id: randomUUID(),
      name: data.name,
      priceCents: data.priceCents,
      paymentMethods: data.paymentMethods,
      features: data.features ?? null,
      asaasProductId: data.asaasProductId ?? null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.saasPlans.push(saasPlan);
    return saasPlan;
  }

  async findAll(): Promise<SaasPlan[]> {
    return this.saasPlans;
  }

  async findById(id: string): Promise<SaasPlan | null> {
    return this.saasPlans.find(plan => plan.id === id) || null;
  }

  async update(id: string, data: Partial<SaasPlan>): Promise<SaasPlan | null> {
    const index = this.saasPlans.findIndex(plan => plan.id === id);
    if (index === -1) {
      return null;
    }

    const updatedPlan = {
      ...this.saasPlans[index],
      ...data,
      updatedAt: new Date()
    } as SaasPlan;

    this.saasPlans[index] = updatedPlan;
    return this.saasPlans[index] ?? null;
  }
}

export default InMemorySaasPlanRepository;