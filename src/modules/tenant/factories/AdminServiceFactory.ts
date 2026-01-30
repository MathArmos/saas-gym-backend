import InMemoryAdminRepository from '../repositories/in-memory/InMemoryAdminRepository';
import PrismaAdminRepository from '../repositories/prisma/PrismaAdminRepository';
import AdminService from '../services/AdminService';

let _adminService: AdminService | null = null;
let _adminRepository: PrismaAdminRepository | InMemoryAdminRepository | null = null;
let _useInMemory: boolean = false;

export const getAdminRepository = (): PrismaAdminRepository | InMemoryAdminRepository => {
    if (!_adminRepository) {
        _adminRepository = _useInMemory
            ? new InMemoryAdminRepository()
            : new PrismaAdminRepository();
    }
    return _adminRepository;
};

export const getAdminService = (): AdminService => {
    if (!_adminService) {
        const repository = getAdminRepository();
        _adminService = new AdminService(repository);
    }
    return _adminService;
};

// Test utilities
export const setAdminRepository = (repository: PrismaAdminRepository | InMemoryAdminRepository): void => {
    _adminRepository = repository;
    _adminService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _adminRepository = null;
    _adminService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _adminRepository = null;
    _adminService = null;
};

export const resetAdminFactory = (): void => {
    _adminService = null;
    _adminRepository = null;
    _useInMemory = false;
};

// Backward compatibility exports
export const adminRepository = getAdminRepository();
export const adminService = getAdminService();
