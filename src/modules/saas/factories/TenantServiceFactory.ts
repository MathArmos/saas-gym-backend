import InMemoryTenantRepository from "../repositories/in-memory/InMemoryTenantRepository";
import TenantService from "../services/TenantService";
import { AsaasClient, AsaasCustomerService } from "../../../shared/integrations/asaas";

const getAsaasApiKey = (): string => {
    const apiKey = process.env.ASAAS_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') {
        throw new Error('ASAAS_API_KEY not configured in .env');
    }
    return apiKey;
};

export const tenantRepository = new InMemoryTenantRepository();
export const asaasClient = new AsaasClient(getAsaasApiKey());
export const asaasCustomerService = new AsaasCustomerService(asaasClient);

export const tenantService = new TenantService(tenantRepository, asaasCustomerService);


