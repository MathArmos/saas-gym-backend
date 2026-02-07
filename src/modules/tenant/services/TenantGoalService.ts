import { TenantGoal, CreateTenantGoal, UpdateTenantGoal } from '../models/TenantGoal';
import { ITenantGoalRepository } from '../repositories/ITenantGoalRepository';
import { NotFoundError, ConflictError, ValidationError } from '../../../shared/errors';

class TenantGoalService {
    constructor(
        private readonly _tenantGoalRepository: ITenantGoalRepository
    ) {}

    async createGoal(data: CreateTenantGoal): Promise<TenantGoal> {
        // Validate month (1-12)
        if (data.month < 1 || data.month > 12) {
            throw new ValidationError('Mes deve estar entre 1 e 12');
        }

        // Validate year (reasonable range)
        const currentYear = new Date().getFullYear();
        if (data.year < currentYear - 5 || data.year > currentYear + 5) {
            throw new ValidationError('Ano deve estar em um intervalo razoavel');
        }

        // Validate revenueCents
        if (data.revenueCents <= 0) {
            throw new ValidationError('Meta de receita deve ser maior que zero');
        }

        // Validate membersCount if provided
        if (data.membersCount !== undefined && data.membersCount < 0) {
            throw new ValidationError('Meta de membros deve ser maior ou igual a zero');
        }

        // Check if goal already exists for this month/year
        const existingGoal = await this._tenantGoalRepository.findByYearMonth(
            data.tenantId,
            data.year,
            data.month
        );

        if (existingGoal) {
            throw new ConflictError('Ja existe uma meta definida para este mes/ano');
        }

        return this._tenantGoalRepository.create(data);
    }

    async getAllGoals(tenantId: string): Promise<TenantGoal[]> {
        return this._tenantGoalRepository.findAll(tenantId);
    }

    async getGoalById(id: string, tenantId: string): Promise<TenantGoal> {
        const goal = await this._tenantGoalRepository.findById(id, tenantId);

        if (!goal) {
            throw new NotFoundError('Meta nao encontrada');
        }

        return goal;
    }

    async getGoalByYearMonth(tenantId: string, year: number, month: number): Promise<TenantGoal | null> {
        return this._tenantGoalRepository.findByYearMonth(tenantId, year, month);
    }

    async updateGoal(id: string, tenantId: string, data: UpdateTenantGoal): Promise<TenantGoal> {
        const existingGoal = await this._tenantGoalRepository.findById(id, tenantId);

        if (!existingGoal) {
            throw new NotFoundError('Meta nao encontrada');
        }

        // Validate revenueCents if provided
        if (data.revenueCents !== undefined && data.revenueCents <= 0) {
            throw new ValidationError('Meta de receita deve ser maior que zero');
        }

        // Validate membersCount if provided (can be null to clear the value)
        if (data.membersCount !== undefined && data.membersCount !== null && data.membersCount < 0) {
            throw new ValidationError('Meta de membros deve ser maior ou igual a zero');
        }

        const updatedGoal = await this._tenantGoalRepository.update(id, tenantId, data);

        if (!updatedGoal) {
            throw new NotFoundError('Meta nao encontrada');
        }

        return updatedGoal;
    }

    async deleteGoal(id: string, tenantId: string): Promise<void> {
        const existingGoal = await this._tenantGoalRepository.findById(id, tenantId);

        if (!existingGoal) {
            throw new NotFoundError('Meta nao encontrada');
        }

        const deleted = await this._tenantGoalRepository.delete(id, tenantId);

        if (!deleted) {
            throw new NotFoundError('Meta nao encontrada');
        }
    }
}

export default TenantGoalService;
