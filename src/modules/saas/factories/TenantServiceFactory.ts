import InMemoryTenantRepository from "../repositories/in-memory/InMemoryTenantRepository";
import TenantService from "../services/TenantService";
import { AsaasClient, AsaasPaymentGateway } from "../../../shared/integrations/asaas";
import { ICustomerGateway } from "../../../shared/integrations/interfaces";

let _tenantService: TenantService | null = null;
let _tenantRepository: InMemoryTenantRepository | null = null;
let _customerGateway: ICustomerGateway | null = null;

const getAsaasApiKey = (): string => {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        throw new Error('ASAAS_API_KEY not configured in .env');
    }
    return apiKey;
};

export const getTenantRepository = (): InMemoryTenantRepository => {
    if (!_tenantRepository) {
        _tenantRepository = new InMemoryTenantRepository();
    }
    return _tenantRepository;
};

export const getCustomerGateway = (): ICustomerGateway => {
    if (!_customerGateway) {
        const asaasClient = new AsaasClient(getAsaasApiKey());
        _customerGateway = new AsaasPaymentGateway(asaasClient);
    }
    return _customerGateway;
};

export const getTenantService = (): TenantService => {
    if (!_tenantService) {
        const repository = getTenantRepository();
        const customerGateway = getCustomerGateway();
        _tenantService = new TenantService(repository, customerGateway);
    }
    return _tenantService;
};

// Test utilities - allows dependency injection for testing
export const setCustomerGateway = (gateway: ICustomerGateway): void => {
    _customerGateway = gateway;
    _tenantService = null; // Force service recreation with new gateway
};

export const resetTenantFactory = (): void => {
    _tenantService = null;
    _tenantRepository = null;
    _customerGateway = null;
};
