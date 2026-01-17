import InMemorySaasSubscriptionRepository from "../repositories/in-memory/InMemorySaasSubscriptionRepositry";
import SaasSubscriptionService from "../services/SaasSubscriptionService";
import { AsaasClient, AsaasPaymentGateway } from "../../../shared/integrations/asaas";
import { ISubscriptionGateway } from "../../../shared/integrations/interfaces";
import { getTenantRepository } from "./TenantServiceFactory";
import { saasPlanRepository } from "./SaasPlanServiceFactory";

let _subscriptionService: SaasSubscriptionService | null = null;
let _subscriptionRepository: InMemorySaasSubscriptionRepository | null = null;
let _subscriptionGateway: ISubscriptionGateway | null = null;

const getAsaasApiKey = (): string => {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        throw new Error('ASAAS_API_KEY not configured in .env');
    }
    return apiKey;
};

export const getSubscriptionRepository = (): InMemorySaasSubscriptionRepository => {
    if (!_subscriptionRepository) {
        _subscriptionRepository = new InMemorySaasSubscriptionRepository();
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
        const subscriptionGateway = getSubscriptionGateway();

        _subscriptionService = new SaasSubscriptionService(
            subscriptionRepo,
            tenantRepo,
            saasPlanRepository,
            subscriptionGateway
        );
    }
    return _subscriptionService;
};