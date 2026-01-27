import PrismaSaasAdminRepository from '../../saas/repositories/prisma/PrismaSaasAdminRepository';
import AuthService from '../services/AuthService';

let _authService: AuthService | null = null;
let _saasAdminRepository: PrismaSaasAdminRepository | null = null;

export const getSaasAdminRepository = (): PrismaSaasAdminRepository => {
    if (!_saasAdminRepository) {
        _saasAdminRepository = new PrismaSaasAdminRepository();
    }
    return _saasAdminRepository;
};

export const getAuthService = (): AuthService => {
    if (!_authService) {
        const repository = getSaasAdminRepository();
        _authService = new AuthService(repository);
    }
    return _authService;
};

export const resetAuthFactory = (): void => {
    _authService = null;
    _saasAdminRepository = null;
};

export const authService = getAuthService();