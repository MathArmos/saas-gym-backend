import InMemorySaasPlanRepository from "../repositories/in-memory/InMemorySaasPlanRepository";
import { ICreateSaasPlan, IUpdateSaasPlan } from "../controllers/schemas/SaasPlanSchema";
import { SaasInterval } from "../models";

class SaasPlanService {

    constructor(
        private readonly _inMemorySaasPlanRepository: InMemorySaasPlanRepository) {}

    async createSaasPlan(data: ICreateSaasPlan) {
        const existingPlan = await this._inMemorySaasPlanRepository.findByNameAndInterval(
            data.name,
            data.interval as SaasInterval
        );

        if (existingPlan) {
            throw new Error(`Plano ${data.name} ${data.interval} já existe`);
        }

        const createData: Parameters<typeof this._inMemorySaasPlanRepository.create>[0] = {
            name: data.name,
            interval: data.interval as SaasInterval,
            priceCents: data.priceCents,
            paymentMethods: data.paymentMethods as string[],
        };

        if (data.features !== undefined) createData.features = data.features;
        if (data.gatewayProductId !== undefined) createData.gatewayProductId = data.gatewayProductId;

        const createdPlan = await this._inMemorySaasPlanRepository.create(createData);

        return createdPlan;
    }

    async getAllSaasPlans() {
        const plans = await this._inMemorySaasPlanRepository.findAll();
        return plans.filter(plan => plan.isActive);
    }

    async getSaasPlanById(id: string) {
        const plan = await this._inMemorySaasPlanRepository.findById(id);

        if (!plan) {
            throw new Error('Plano não encontrado');
        }

        return plan;
    }

    async updateSaasPlan(id: string, data: IUpdateSaasPlan) {
        const existingPlan = await this._inMemorySaasPlanRepository.findById(id);

        if (!existingPlan) {
            throw new Error('Plano não encontrado');
        }

        if (data.name || data.interval) {
            const nameToCheck = data.name ?? existingPlan.name;
            const intervalToCheck = (data.interval ?? existingPlan.interval) as SaasInterval;

            const duplicatePlan = await this._inMemorySaasPlanRepository.findByNameAndInterval(
                nameToCheck,
                intervalToCheck
            );

            if (duplicatePlan && duplicatePlan.id !== id) {
                throw new Error(`Plano ${nameToCheck} ${intervalToCheck} já existe`);
            }
        }

        const updateData: Parameters<typeof this._inMemorySaasPlanRepository.update>[1] = {};

        if (data.name !== undefined) updateData.name = data.name;
        if (data.interval !== undefined) updateData.interval = data.interval as SaasInterval;
        if (data.priceCents !== undefined) updateData.priceCents = data.priceCents;
        if (data.paymentMethods !== undefined) updateData.paymentMethods = data.paymentMethods as string[];
        if (data.features !== undefined) updateData.features = data.features;
        if (data.gatewayProductId !== undefined) updateData.gatewayProductId = data.gatewayProductId;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;

        const updatedPlan = await this._inMemorySaasPlanRepository.update(id, updateData);

        return updatedPlan;
    }

    async archiveSaasPlan(id: string) {
        const existingPlan = await this._inMemorySaasPlanRepository.findById(id);

        if (!existingPlan) {
            throw new Error('Plano não encontrado');
        }

        if (!existingPlan.isActive) {
            throw new Error('Plano já está arquivado');
        }

        const archivedPlan = await this._inMemorySaasPlanRepository.update(id, {
            isActive: false
        });

        return archivedPlan;
    }
}

export default SaasPlanService;