import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository';
import PrismaModalityRepository from '../repositories/prisma/PrismaModalityRepository';
import ModalityService from '../services/ModalityService';

let _modalityService: ModalityService | null = null;
let _modalityRepository: PrismaModalityRepository | InMemoryModalityRepository | null = null;
let _useInMemory: boolean = false;

export const getModalityRepository = (): PrismaModalityRepository | InMemoryModalityRepository => {
    if (!_modalityRepository) {
        _modalityRepository = _useInMemory
            ? new InMemoryModalityRepository()
            : new PrismaModalityRepository();
    }
    return _modalityRepository;
};

export const getModalityService = (): ModalityService => {
    if (!_modalityService) {
        const repository = getModalityRepository();
        _modalityService = new ModalityService(repository);
    }
    return _modalityService;
};

// Test utilities
export const setModalityRepository = (repository: PrismaModalityRepository | InMemoryModalityRepository): void => {
    _modalityRepository = repository;
    _modalityService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _modalityRepository = null;
    _modalityService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _modalityRepository = null;
    _modalityService = null;
};

export const resetModalityFactory = (): void => {
    _modalityService = null;
    _modalityRepository = null;
    _useInMemory = false;
};

// Backward compatibility exports
export const modalityRepository = getModalityRepository();
export const modalityService = getModalityService();
