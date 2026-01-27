import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository';
import PrismaPlanRepository from '../repositories/prisma/PrismaPlanRepository';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository';
import PrismaModalityRepository from '../repositories/prisma/PrismaModalityRepository';
import PlanService from '../services/PlanService';
import { getModalityRepository } from './ModalityServiceFactory';

let _planService: PlanService | null = null;
let _planRepository: PrismaPlanRepository | InMemoryPlanRepository | null = null;
let _useInMemory: boolean = false;

export const getPlanRepository = (): PrismaPlanRepository | InMemoryPlanRepository => {
    if (!_planRepository) {
        _planRepository = _useInMemory
            ? new InMemoryPlanRepository()
            : new PrismaPlanRepository();
    }
    return _planRepository;
};

export const getPlanService = (): PlanService => {
    if (!_planService) {
        const planRepository = getPlanRepository();
        const modalityRepository = getModalityRepository();
        _planService = new PlanService(planRepository, modalityRepository);
    }
    return _planService;
};

// Test utilities
export const setPlanRepository = (repository: PrismaPlanRepository | InMemoryPlanRepository): void => {
    _planRepository = repository;
    _planService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _planRepository = null;
    _planService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _planRepository = null;
    _planService = null;
};

export const resetPlanFactory = (): void => {
    _planService = null;
    _planRepository = null;
    _useInMemory = false;
};

// Backward compatibility exports
export const planRepository = getPlanRepository();
export const planService = getPlanService();
