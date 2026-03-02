import InMemorySaasAdminRepository from '../../saas/repositories/in-memory/InMemorySaasAdminRepository';
import PrismaSaasAdminRepository from '../../saas/repositories/prisma/PrismaSaasAdminRepository';
import InMemoryAdminRepository from '../../tenant/repositories/in-memory/InMemoryAdminRepository';
import PrismaAdminRepository from '../../tenant/repositories/prisma/PrismaAdminRepository';
import InMemoryTenantRepository from '../../saas/repositories/in-memory/InMemoryTenantRepository';
import PrismaTenantRepository from '../../saas/repositories/prisma/PrismaTenantRepository';
import AuthService from '../services/AuthService';

let _authService: AuthService | null = null;
let _saasAdminRepository: PrismaSaasAdminRepository | InMemorySaasAdminRepository | null = null;
let _tenantAdminRepository: PrismaAdminRepository | InMemoryAdminRepository | null = null;
let _tenantRepository: PrismaTenantRepository | InMemoryTenantRepository | null = null;
let _useInMemory: boolean = false;

export const getSaasAdminRepository = (): PrismaSaasAdminRepository | InMemorySaasAdminRepository => {
    if (!_saasAdminRepository) {
        _saasAdminRepository = _useInMemory
            ? new InMemorySaasAdminRepository()
            : new PrismaSaasAdminRepository();
    }
    return _saasAdminRepository;
};

export const getTenantAdminRepository = (): PrismaAdminRepository | InMemoryAdminRepository => {
    if (!_tenantAdminRepository) {
        _tenantAdminRepository = _useInMemory
            ? new InMemoryAdminRepository()
            : new PrismaAdminRepository();
    }
    return _tenantAdminRepository;
};

export const getTenantRepository = (): PrismaTenantRepository | InMemoryTenantRepository => {
    if (!_tenantRepository) {
        _tenantRepository = _useInMemory
            ? new InMemoryTenantRepository()
            : new PrismaTenantRepository();
    }
    return _tenantRepository;
};

export const getAuthService = (): AuthService => {
    if (!_authService) {
        _authService = new AuthService(
            getSaasAdminRepository() as PrismaSaasAdminRepository,
            getTenantAdminRepository() as PrismaAdminRepository,
            getTenantRepository() as PrismaTenantRepository
        );
    }
    return _authService;
};

// Test utilities
export const setSaasAdminRepository = (repository: PrismaSaasAdminRepository | InMemorySaasAdminRepository): void => {
    _saasAdminRepository = repository;
    _authService = null;
};

export const setTenantAdminRepository = (repository: PrismaAdminRepository | InMemoryAdminRepository): void => {
    _tenantAdminRepository = repository;
    _authService = null;
};

export const setTenantRepository = (repository: PrismaTenantRepository | InMemoryTenantRepository): void => {
    _tenantRepository = repository;
    _authService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _saasAdminRepository = null;
    _tenantAdminRepository = null;
    _tenantRepository = null;
    _authService = null;
};

export const resetAuthFactory = (): void => {
    _authService = null;
    _saasAdminRepository = null;
    _tenantAdminRepository = null;
    _tenantRepository = null;
    _useInMemory = false;
};

export const authService = getAuthService();
