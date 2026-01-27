import { Plan, CreatePlanData, UpdatePlanData } from '../models/Plan';
import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository';
import PrismaPlanRepository from '../repositories/prisma/PrismaPlanRepository';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository';
import PrismaModalityRepository from '../repositories/prisma/PrismaModalityRepository';
import { NotFoundError, ConflictError } from '../../../shared/errors';

type PlanRepository = InMemoryPlanRepository | PrismaPlanRepository;
type ModalityRepository = InMemoryModalityRepository | PrismaModalityRepository;

class PlanService {

    constructor(
        private readonly _planRepository: PlanRepository,
        private readonly _modalityRepository: ModalityRepository
    ) {}

    async createPlan(data: CreatePlanData): Promise<Plan> {
        // Verificar se modalidade existe e pertence ao tenant
        const modality = await this._modalityRepository.findById(data.modalityId, data.tenantId);
        if (!modality) {
            throw new NotFoundError('Modalidade nao encontrada');
        }

        if (!modality.isActive) {
            throw new ConflictError('Modalidade esta arquivada');
        }

        // Verificar nome único por tenant
        const existingPlan = await this._planRepository.findByName(data.name, data.tenantId);
        if (existingPlan) {
            throw new ConflictError('Plano com este nome ja existe');
        }

        return this._planRepository.create(data);
    }

    async getAllPlans(tenantId: string): Promise<Plan[]> {
        const plans = await this._planRepository.findAll(tenantId);
        return plans.filter(p => p.isActive);
    }

    async getPlanById(id: string, tenantId: string): Promise<Plan> {
        const plan = await this._planRepository.findById(id, tenantId);

        if (!plan) {
            throw new NotFoundError('Plano nao encontrado');
        }

        return plan;
    }

    async updatePlan(id: string, tenantId: string, data: UpdatePlanData): Promise<Plan> {
        const existingPlan = await this._planRepository.findById(id, tenantId);

        if (!existingPlan) {
            throw new NotFoundError('Plano nao encontrado');
        }

        // Verificar se modalidade existe (se estiver sendo alterada)
        if (data.modalityId && data.modalityId !== existingPlan.modalityId) {
            const modality = await this._modalityRepository.findById(data.modalityId, tenantId);
            if (!modality) {
                throw new NotFoundError('Modalidade nao encontrada');
            }
            if (!modality.isActive) {
                throw new ConflictError('Modalidade esta arquivada');
            }
        }

        // Verificar unicidade do nome (se estiver sendo alterado)
        if (data.name && data.name !== existingPlan.name) {
            const planWithSameName = await this._planRepository.findByName(data.name, tenantId);
            if (planWithSameName) {
                throw new ConflictError('Plano com este nome ja existe');
            }
        }

        const updatedPlan = await this._planRepository.update(id, tenantId, data);

        if (!updatedPlan) {
            throw new NotFoundError('Plano nao encontrado');
        }

        return updatedPlan;
    }

    async archivePlan(id: string, tenantId: string): Promise<Plan> {
        const existingPlan = await this._planRepository.findById(id, tenantId);

        if (!existingPlan) {
            throw new NotFoundError('Plano nao encontrado');
        }

        if (!existingPlan.isActive) {
            throw new ConflictError('Plano ja esta arquivado');
        }

        // TODO: Verificar se existem Members ativos vinculados antes de arquivar

        const archivedPlan = await this._planRepository.archive(id, tenantId);

        if (!archivedPlan) {
            throw new NotFoundError('Plano nao encontrado');
        }

        return archivedPlan;
    }
}

export default PlanService;
