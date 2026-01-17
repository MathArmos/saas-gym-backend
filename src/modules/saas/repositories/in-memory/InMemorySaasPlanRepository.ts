import { SaasPlan, CreateSaasPlanData, UpdateSaasPlanData, SaasInterval } from "../../models";
import { randomUUID } from "crypto";

class InMemorySaasPlanRepository {
  private saasPlans: SaasPlan[] = [];

  async create(data: CreateSaasPlanData): Promise<SaasPlan> {
    const saasPlan: SaasPlan = {
      id: randomUUID(),
      name: data.name,
      interval: data.interval,
      priceCents: data.priceCents,
      paymentMethods: data.paymentMethods,
      features: data.features ?? null,
      gatewayProductId: data.gatewayProductId ?? null,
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

  async findByNameAndInterval(name: string, interval: SaasInterval): Promise<SaasPlan | null> {
    return this.saasPlans.find(
      plan => plan.name === name && plan.interval === interval
    ) || null;
  }

  async update(id: string, data: UpdateSaasPlanData): Promise<SaasPlan | null> {
    const index = this.saasPlans.findIndex(plan => plan.id === id);
    if (index === -1) {
      return null;
    }

    const currentPlan = this.saasPlans[index]!;
    const updatedPlan: SaasPlan = {
      id: currentPlan.id,
      name: data.name ?? currentPlan.name,
      interval: data.interval ?? currentPlan.interval,
      priceCents: data.priceCents ?? currentPlan.priceCents,
      paymentMethods: data.paymentMethods ?? currentPlan.paymentMethods,
      features: data.features !== undefined ? data.features : currentPlan.features,
      gatewayProductId: data.gatewayProductId !== undefined ? data.gatewayProductId : currentPlan.gatewayProductId,
      isActive: data.isActive ?? currentPlan.isActive,
      createdAt: currentPlan.createdAt,
      updatedAt: new Date()
    };

    this.saasPlans[index] = updatedPlan;
    return updatedPlan;
  }
}

export default InMemorySaasPlanRepository;