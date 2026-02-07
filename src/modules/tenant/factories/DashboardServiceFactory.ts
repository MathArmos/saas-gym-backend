import InMemoryDashboardRepository from '../repositories/in-memory/InMemoryDashboardRepository';
import PrismaDashboardRepository from '../repositories/prisma/PrismaDashboardRepository';
import DashboardService from '../services/DashboardService';
import { IDashboardRepository } from '../repositories/IDashboardRepository';
import { getPaymentRepository } from './PaymentServiceFactory';
import { getMemberRepository } from './MemberServiceFactory';
import { getPlanRepository } from './PlanServiceFactory';
import { getTenantGoalRepository } from './TenantGoalServiceFactory';

let _dashboardService: DashboardService | null = null;
let _dashboardRepository: IDashboardRepository | null = null;
let _useInMemory: boolean = false;

export const getDashboardRepository = (): IDashboardRepository => {
    if (!_dashboardRepository) {
        if (_useInMemory) {
            const paymentRepository = getPaymentRepository();
            const memberRepository = getMemberRepository();
            const planRepository = getPlanRepository();
            const tenantGoalRepository = getTenantGoalRepository();

            _dashboardRepository = new InMemoryDashboardRepository(
                paymentRepository,
                memberRepository,
                planRepository,
                tenantGoalRepository
            );
        } else {
            _dashboardRepository = new PrismaDashboardRepository();
        }
    }
    return _dashboardRepository;
};

export const getDashboardService = (): DashboardService => {
    if (!_dashboardService) {
        const dashboardRepository = getDashboardRepository();
        _dashboardService = new DashboardService(dashboardRepository);
    }
    return _dashboardService;
};

// Test utilities
export const setDashboardRepository = (repository: IDashboardRepository): void => {
    _dashboardRepository = repository;
    _dashboardService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _dashboardRepository = null;
    _dashboardService = null;
};

export const usePrismaRepository = (): void => {
    _useInMemory = false;
    _dashboardRepository = null;
    _dashboardService = null;
};

export const resetDashboardFactory = (): void => {
    _dashboardService = null;
    _dashboardRepository = null;
    _useInMemory = false;
};
