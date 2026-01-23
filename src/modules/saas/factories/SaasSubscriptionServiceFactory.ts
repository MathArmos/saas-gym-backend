import InMemorySaasSubscriptionRepository from "../repositories/in-memory/InMemorySaasSubscriptionRepositry";
import PrismaSaasSubscriptionRepository from "../repositories/prisma/PrismaSaasSubscriptionRepository";
import SaasSubscriptionService from "../services/SaasSubscriptionService";
import { AsaasClient, AsaasPaymentGateway } from "../../../shared/integrations/asaas";
import { ISubscriptionGateway } from "../../../shared/integrations/interfaces";
import { getTenantRepository } from "./TenantServiceFactory";
import { getSaasPlanRepository } from "./SaasPlanServiceFactory";
import PrismaTenantRepository from "../repositories/prisma/PrismaTenantRepository";
import PrismaSaasPlanRepository from "../repositories/prisma/PrismaSaasPlanRepository";

let _subscriptionService: SaasSubscriptionService | null = null;
let _subscriptionRepository: PrismaSaasSubscriptionRepository | InMemorySaasSubscriptionRepository | null = null;
let _subscriptionGateway: ISubscriptionGateway | null = null;
let _useInMemory: boolean = false;

const getAsaasApiKey = (): string => {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        throw new Error('ASAAS_API_KEY not configured in .env');
    }
    return apiKey;
};

export const getSubscriptionRepository = (): PrismaSaasSubscriptionRepository | InMemorySaasSubscriptionRepository => {
    if (!_subscriptionRepository) {
        _subscriptionRepository = _useInMemory
            ? new InMemorySaasSubscriptionRepository()
            : new PrismaSaasSubscriptionRepository();
    }
    return _subscriptionRepository;
};

export const getSubscriptionGateway = (): ISubscriptionGateway => {
    if (!_subscriptionGateway) {
        const asaasClient = new AsaasClient(getAsaasApiKey());
        _subscriptionGateway = new AsaasPaymentGateway(asaasClient);
    }
    return _subscriptionGateway;
};

export const getSaasSubscriptionService = (): SaasSubscriptionService => {
    if (!_subscriptionService) {
        const subscriptionRepo = getSubscriptionRepository();
        const tenantRepo = getTenantRepository();
        const planRepo = getSaasPlanRepository();
        const subscriptionGateway = getSubscriptionGateway();

        _subscriptionService = new SaasSubscriptionService(
            subscriptionRepo as PrismaSaasSubscriptionRepository,
            tenantRepo as PrismaTenantRepository,
            planRepo as PrismaSaasPlanRepository,
            subscriptionGateway
        );
    }
    return _subscriptionService;
};

// Test utilities
export const setSubscriptionRepository = (repository: PrismaSaasSubscriptionRepository | InMemorySaasSubscriptionRepository): void => {
    _subscriptionRepository = repository;
    _subscriptionService = null;
};

export const setSubscriptionGateway = (gateway: ISubscriptionGateway): void => {
    _subscriptionGateway = gateway;
    _subscriptionService = null;
};

export const useInMemoryRepository = (): void => {
    _useInMemory = true;
    _subscriptionRepository = null;
    _subscriptionService = null;
};

export const resetSaasSubscriptionFactory = (): void => {
    _subscriptionService = null;
    _subscriptionRepository = null;
    _subscriptionGateway = null;
    _useInMemory = false;
};
