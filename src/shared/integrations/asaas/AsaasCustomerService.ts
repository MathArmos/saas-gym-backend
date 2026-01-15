import AsaasClient from './AsaasClient';
import {
    CreateAsaasCustomerData,
    UpdateAsaasCustomerData,
    AsaasCustomerResponse
} from './types';

class AsaasCustomerService {
    constructor(private readonly client: AsaasClient) {}

    async create(data: CreateAsaasCustomerData): Promise<AsaasCustomerResponse> {
        return this.client.post<AsaasCustomerResponse>('/customers', data);
    }

    async getById(customerId: string): Promise<AsaasCustomerResponse> {
        return this.client.get<AsaasCustomerResponse>(`/customers/${customerId}`);
    }

    async update(customerId: string, data: UpdateAsaasCustomerData): Promise<AsaasCustomerResponse> {
        return this.client.put<AsaasCustomerResponse>(`/customers/${customerId}`, data);
    }

    async delete(customerId: string): Promise<{ deleted: boolean; id: string }> {
        return this.client.delete<{ deleted: boolean; id: string }>(`/customers/${customerId}`);
    }
}

export default AsaasCustomerService;
