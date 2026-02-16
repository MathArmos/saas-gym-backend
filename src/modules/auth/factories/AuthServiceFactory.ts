import InMemorySaasAdminRepository from '../../saas/repositories/in-memory/InMemorySaasAdminRepository';
import PrismaSaasAdminRepository from '../../saas/repositories/prisma/PrismaSaasAdminRepository';
import AuthService from '../services/AuthService';

let _authService: AuthService | null = null;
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

export const getAuthService = (): AuthService => {
    if (!_authService) {
        const repository = getSaasAdminRepository();
        _authService = new AuthService(repository as PrismaSaasAdminRepository);
    }
    return _authService;
};

// Test utilities
export const setSaasAdminRepository = (repository: PrismaSaasAdminRepository | InMemorySaasAdminRepository): void => {
    _saasAdminRepository = repository;
    _authService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _saasAdminRepository = null;
    _authService = null;
};

export const resetAuthFactory = (): void => {
    _authService = null;
    _saasAdminRepository = null;
    _useInMemory = false;
};

export const authService = getAuthService();