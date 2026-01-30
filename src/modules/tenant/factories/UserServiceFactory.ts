import InMemoryUserRepository from '../repositories/in-memory/InMemoryUserRepository';
import UserService from '../services/UserService';

let _userService: UserService | null = null;
let _userRepository: InMemoryUserRepository | null = null;
let _useInMemory: boolean = true;

export const getUserRepository = (): InMemoryUserRepository => {
    if (!_userRepository) {
        _userRepository = new InMemoryUserRepository();
    }
    return _userRepository;
};

export const getUserService = (): UserService => {
    if (!_userService) {
        const repository = getUserRepository();
        _userService = new UserService(repository);
    }
    return _userService;
};

// Test utilities
export const setUserRepository = (repository: InMemoryUserRepository): void => {
    _userRepository = repository;
    _userService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _userRepository = null;
    _userService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _userRepository = null;
    _userService = null;
};

export const resetUserFactory = (): void => {
    _userService = null;
    _userRepository = null;
    _useInMemory = true;
};

// Backward compatibility exports
export const userRepository = getUserRepository();
export const userService = getUserService();
