import AsaasClient from './AsaasClient';
import {
    CreateAsaasSubscriptionData,
    AsaasSubscriptionResponse
} from './types';

class AsaasSubscriptionService {
    constructor(private readonly client: AsaasClient) {}

    async create(data: CreateAsaasSubscriptionData): Promise<AsaasSubscriptionResponse> {
        return this.client.post<AsaasSubscriptionResponse>('/subscriptions', data);
    }

    async getById(subscriptionId: string): Promise<AsaasSubscriptionResponse> {
        return this.client.get<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
    }

    async cancel(subscriptionId: string): Promise<AsaasSubscriptionResponse> {
        return this.client.delete<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
    }
}

export default AsaasSubscriptionService;