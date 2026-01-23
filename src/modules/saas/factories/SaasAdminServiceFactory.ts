import InMemorySaasAdminRepository from "../repositories/in-memory/InMemorySaasAdminRepository";
import PrismaSaasAdminRepository from "../repositories/prisma/PrismaSaasAdminRepository";
import SaasAdminService from "../services/SaasAdminService";

let _saasAdminService: SaasAdminService | null = null;
let _saasAdminRepository: PrismaSaasAdminRepository | InMemorySaasAdminRepository | null = null;
let _useInMemory: boolean = false;

export const getSaasAdminRepository = (): PrismaSaasAdminRepository | InMemorySaasAdminRepository => {
    if (!_saasAdminRepository) {
        _saasAdminRepository = _useInMemory
            ? new InMemorySaasAdminRepository()
            : new PrismaSaasAdminRepository();
    }
    return _saasAdminRepository;
};

export const getSaasAdminService = (): SaasAdminService => {
    if (!_saasAdminService) {
        const repository = getSaasAdminRepository();
        _saasAdminService = new SaasAdminService(repository as PrismaSaasAdminRepository);
    }
    return _saasAdminService;
};

// Test utilities
export const setSaasAdminRepository = (repository: PrismaSaasAdminRepository | InMemorySaasAdminRepository): void => {
    _saasAdminRepository = repository;
    _saasAdminService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _saasAdminRepository = null;
    _saasAdminService = null;
};

export const resetSaasAdminFactory = (): void => {
    _saasAdminService = null;
    _saasAdminRepository = null;
    _useInMemory = false;
};

// Backward compatibility exports
export const saasAdminRepository = getSaasAdminRepository();
export const saasAdminService = getSaasAdminService();
