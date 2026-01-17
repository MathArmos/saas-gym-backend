import AsaasClient from './AsaasClient';
import {
    IPaymentGateway,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse,
    CreateSubscriptionData,
    SubscriptionResponse,
    BillingType,
    BillingCycle
} from '../interfaces';
import {
    AsaasBillingType,
    AsaasCycle,
    AsaasCustomerResponse,
    AsaasSubscriptionResponse
} from './types';

// ============================================================================
// Asaas Payment Gateway Adapter
// Implementa a interface genérica IPaymentGateway usando a API do Asaas
// ============================================================================

class AsaasPaymentGateway implements IPaymentGateway {
    constructor(private readonly client: AsaasClient) {}

    // ========================================================================
    // Customer Methods
    // ========================================================================

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        const asaasData = this.toAsaasCustomerData(data);
        const response = await this.client.post<AsaasCustomerResponse>('/customers', asaasData);
        return this.fromAsaasCustomerResponse(response);
    }

    async getCustomer(customerId: string): Promise<CustomerResponse> {
        const response = await this.client.get<AsaasCustomerResponse>(`/customers/${customerId}`);
        return this.fromAsaasCustomerResponse(response);
    }

    async updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse> {
        const asaasData = this.toAsaasUpdateCustomerData(data);
        const response = await this.client.put<AsaasCustomerResponse>(`/customers/${customerId}`, asaasData);
        return this.fromAsaasCustomerResponse(response);
    }

    async deleteCustomer(customerId: string): Promise<{ deleted: boolean }> {
        const response = await this.client.delete<{ deleted: boolean; id: string }>(`/customers/${customerId}`);
        return { deleted: response.deleted };
    }

    // ========================================================================
    // Subscription Methods
    // ========================================================================

    async createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse> {
        const asaasData = {
            customer: data.customerId,
            billingType: this.toAsaasBillingType(data.billingType),
            value: data.value,
            cycle: this.toAsaasCycle(data.cycle),
            nextDueDate: data.startDate,
            description: data.description,
            externalReference: data.externalReference
        };

        const response = await this.client.post<AsaasSubscriptionResponse>('/subscriptions', asaasData);
        return this.fromAsaasSubscriptionResponse(response);
    }

    async getSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        const response = await this.client.get<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
        return this.fromAsaasSubscriptionResponse(response);
    }

    async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        const response = await this.client.delete<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
        return this.fromAsaasSubscriptionResponse(response);
    }

    // ========================================================================
    // Private: Mappers (Asaas <-> Generic)
    // ========================================================================

    private toAsaasCustomerData(data: CreateCustomerData): Record<string, unknown> {
        return {
            name: data.name,
            cpfCnpj: data.document,
            email: data.email,
            mobilePhone: data.phone?.replace(/\D/g, ''),
            externalReference: data.externalReference,
            postalCode: data.address?.postalCode,
            address: data.address?.street,
            addressNumber: data.address?.number,
            province: data.address?.neighborhood
        };
    }

    private toAsaasUpdateCustomerData(data: UpdateCustomerData): Record<string, unknown> {
        return {
            name: data.name,
            email: data.email,
            mobilePhone: data.phone?.replace(/\D/g, ''),
            postalCode: data.address?.postalCode,
            address: data.address?.street,
            addressNumber: data.address?.number,
            province: data.address?.neighborhood
        };
    }

    private fromAsaasCustomerResponse(response: AsaasCustomerResponse): CustomerResponse {
        return {
            id: response.id,
            name: response.name,
            document: response.cpfCnpj,
            email: response.email,
            phone: response.mobilePhone || response.phone,
            externalReference: response.externalReference
        };
    }

    private fromAsaasSubscriptionResponse(response: AsaasSubscriptionResponse): SubscriptionResponse {
        return {
            id: response.id,
            customerId: response.customer,
            billingType: this.fromAsaasBillingType(response.billingType),
            value: response.value,
            cycle: this.fromAsaasCycle(response.cycle),
            startDate: response.nextDueDate,
            status: response.status,
            description: response.description,
            externalReference: response.externalReference
        };
    }

    private toAsaasBillingType(type: BillingType): AsaasBillingType {
        const mapping: Record<BillingType, AsaasBillingType> = {
            'BOLETO': 'BOLETO',
            'CREDIT_CARD': 'CREDIT_CARD',
            'PIX': 'PIX',
            'DEBIT': 'UNDEFINED',
            'OTHER': 'UNDEFINED'
        };
        return mapping[type];
    }

    private fromAsaasBillingType(type: AsaasBillingType): BillingType {
        const mapping: Record<AsaasBillingType, BillingType> = {
            'BOLETO': 'BOLETO',
            'CREDIT_CARD': 'CREDIT_CARD',
            'PIX': 'PIX',
            'UNDEFINED': 'OTHER'
        };
        return mapping[type];
    }

    private toAsaasCycle(cycle: BillingCycle): AsaasCycle {
        return cycle as AsaasCycle;
    }

    private fromAsaasCycle(cycle: AsaasCycle): BillingCycle {
        return cycle as BillingCycle;
    }
}

export default AsaasPaymentGateway;