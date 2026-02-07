import InMemoryWellhubUserRepository from '../repositories/in-memory/InMemoryWellhubUserRepository';
import InMemoryWellhubCheckinRepository from '../repositories/in-memory/InMemoryWellhubCheckinRepository';
import InMemoryWellhubGymConfigRepository from '../repositories/in-memory/InMemoryWellhubGymConfigRepository';
import PrismaWellhubUserRepository from '../repositories/prisma/PrismaWellhubUserRepository';
import PrismaWellhubCheckinRepository from '../repositories/prisma/PrismaWellhubCheckinRepository';
import PrismaWellhubGymConfigRepository from '../repositories/prisma/PrismaWellhubGymConfigRepository';
import WellhubService from '../services/WellhubService';
import { IWellhubUserRepository } from '../repositories/IWellhubUserRepository';
import { IWellhubCheckinRepository } from '../repositories/IWellhubCheckinRepository';
import { IWellhubGymConfigRepository } from '../repositories/IWellhubGymConfigRepository';

let _wellhubService: WellhubService | null = null;
let _wellhubUserRepository: IWellhubUserRepository | null = null;
let _wellhubCheckinRepository: IWellhubCheckinRepository | null = null;
let _wellhubGymConfigRepository: IWellhubGymConfigRepository | null = null;
let _useInMemory: boolean = false;

export const getWellhubUserRepository = (): IWellhubUserRepository => {
    if (!_wellhubUserRepository) {
        _wellhubUserRepository = _useInMemory
            ? new InMemoryWellhubUserRepository()
            : new PrismaWellhubUserRepository();
    }
    return _wellhubUserRepository;
};

export const getWellhubCheckinRepository = (): IWellhubCheckinRepository => {
    if (!_wellhubCheckinRepository) {
        _wellhubCheckinRepository = _useInMemory
            ? new InMemoryWellhubCheckinRepository()
            : new PrismaWellhubCheckinRepository();
    }
    return _wellhubCheckinRepository;
};

export const getWellhubGymConfigRepository = (): IWellhubGymConfigRepository => {
    if (!_wellhubGymConfigRepository) {
        _wellhubGymConfigRepository = _useInMemory
            ? new InMemoryWellhubGymConfigRepository()
            : new PrismaWellhubGymConfigRepository();
    }
    return _wellhubGymConfigRepository;
};

export const getWellhubService = (): WellhubService => {
    if (!_wellhubService) {
        _wellhubService = new WellhubService(
            getWellhubUserRepository(),
            getWellhubCheckinRepository(),
            getWellhubGymConfigRepository()
        );
    }
    return _wellhubService;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _wellhubUserRepository = null;
    _wellhubCheckinRepository = null;
    _wellhubGymConfigRepository = null;
    _wellhubService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _wellhubUserRepository = null;
    _wellhubCheckinRepository = null;
    _wellhubGymConfigRepository = null;
    _wellhubService = null;
};

export const resetWellhubFactory = (): void => {
    _wellhubService = null;
    _wellhubUserRepository = null;
    _wellhubCheckinRepository = null;
    _wellhubGymConfigRepository = null;
    _useInMemory = false;
};
