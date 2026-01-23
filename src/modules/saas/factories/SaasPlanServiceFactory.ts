import InMemorySaasPlanRepository from "../repositories/in-memory/InMemorySaasPlanRepository";
import PrismaSaasPlanRepository from "../repositories/prisma/PrismaSaasPlanRepository";
import SaasPlanService from "../services/SaasPlanService";

let _saasPlanService: SaasPlanService | null = null;
let _saasPlanRepository: PrismaSaasPlanRepository | InMemorySaasPlanRepository | null = null;
let _useInMemory: boolean = false;

export const getSaasPlanRepository = (): PrismaSaasPlanRepository | InMemorySaasPlanRepository => {
    if (!_saasPlanRepository) {
        _saasPlanRepository = _useInMemory
            ? new InMemorySaasPlanRepository()
            : new PrismaSaasPlanRepository();
    }
    return _saasPlanRepository;
};

export const getSaasPlanService = (): SaasPlanService => {
    if (!_saasPlanService) {
        const repository = getSaasPlanRepository();
        _saasPlanService = new SaasPlanService(repository as PrismaSaasPlanRepository);
    }
    return _saasPlanService;
};

// Test utilities
export const setSaasPlanRepository = (repository: PrismaSaasPlanRepository | InMemorySaasPlanRepository): void => {
    _saasPlanRepository = repository;
    _saasPlanService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _saasPlanRepository = null;
    _saasPlanService = null;
};

export const resetSaasPlanFactory = (): void => {
    _saasPlanService = null;
    _saasPlanRepository = null;
    _useInMemory = false;
};

// Backward compatibility exports
export const saasPlanRepository = getSaasPlanRepository();
export const saasPlanService = getSaasPlanService();
