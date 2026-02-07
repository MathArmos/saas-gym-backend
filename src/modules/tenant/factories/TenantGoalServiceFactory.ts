import InMemoryTenantGoalRepository from '../repositories/in-memory/InMemoryTenantGoalRepository';
import PrismaTenantGoalRepository from '../repositories/prisma/PrismaTenantGoalRepository';
import TenantGoalService from '../services/TenantGoalService';
import { ITenantGoalRepository } from '../repositories/ITenantGoalRepository';

let _tenantGoalService: TenantGoalService | null = null;
let _tenantGoalRepository: ITenantGoalRepository | null = null;
let _useInMemory: boolean = false;

export const getTenantGoalRepository = (): ITenantGoalRepository => {
    if (!_tenantGoalRepository) {
        _tenantGoalRepository = _useInMemory
            ? new InMemoryTenantGoalRepository()
            : new PrismaTenantGoalRepository();
    }
    return _tenantGoalRepository;
};

export const getTenantGoalService = (): TenantGoalService => {
    if (!_tenantGoalService) {
        const tenantGoalRepository = getTenantGoalRepository();
        _tenantGoalService = new TenantGoalService(tenantGoalRepository);
    }
    return _tenantGoalService;
};

// Test utilities
export const setTenantGoalRepository = (repository: ITenantGoalRepository): void => {
    _tenantGoalRepository = repository;
    _tenantGoalService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _tenantGoalRepository = null;
    _tenantGoalService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _tenantGoalRepository = null;
    _tenantGoalService = null;
};

export const resetTenantGoalFactory = (): void => {
    _tenantGoalService = null;
    _tenantGoalRepository = null;
    _useInMemory = false;
};
