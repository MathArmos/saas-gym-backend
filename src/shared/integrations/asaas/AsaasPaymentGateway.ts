import AsaasClient from './AsaasClient';
import {
    ICustomerGateway,
    ISubscriptionGateway,
    IPaymentGatewayOperations,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse,
    CreateSubscriptionData,
    SubscriptionResponse,
    CreatePaymentData,
    PaymentResponse,
    BillingType,
    BillingCycle
} from '../interfaces';
import {
    AsaasBillingType,
    AsaasCycle,
    AsaasCustomerResponse,
    AsaasSubscriptionResponse,
    AsaasPaymentResponse,
    CreateAsaasSubscriptionData
} from './types';

// ============================================================================
// Asaas Payment Gateway Adapter
// Implementa ICustomerGateway e ISubscriptionGateway para o módulo SaaS
// ============================================================================

class AsaasPaymentGateway implements ICustomerGateway, ISubscriptionGateway, IPaymentGatewayOperations {
    constructor(private readonly client: AsaasClient) { }

    // ========================================================================
    // Customer Methods
    // ========================================================================

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        const asaasData = this.toAsaasCustomerData(data);
        const response = await this.client.post<AsaasCustomerResponse>('/customers', asaasData);
        return this.fromAsaasCustomerResponse(response);
    }

    async getCustomer(customerId: string): Promise<CustomerResponse | null> {
        try {
            const response = await this.client.get<AsaasCustomerResponse>(`/customers/${customerId}`);
            return this.fromAsaasCustomerResponse(response);
        } catch (error: any) {
            if (error.statusCode === 404) return null;
            throw error;
        }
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
        const asaasData: CreateAsaasSubscriptionData = {
            customer: data.customerId,
            billingType: this.toAsaasBillingType(data.billingType),
            value: data.value,
            cycle: this.toAsaasCycle(data.cycle),
            nextDueDate: data.startDate
        };

        if (data.description) asaasData.description = data.description;
        if (data.externalReference) asaasData.externalReference = data.externalReference;

        if (data.creditCard) {
            asaasData.creditCard = {
                holderName: data.creditCard.holderName,
                number: data.creditCard.number,
                expiryMonth: data.creditCard.expiryMonth,
                expiryYear: data.creditCard.expiryYear,
                ccv: data.creditCard.cvv  // ICreditCard.cvv → AsaasCreditCard.ccv
            };
        }

        if (data.creditCardHolderInfo) {
            const holderInfo = data.creditCardHolderInfo;
            asaasData.creditCardHolderInfo = {
                name: holderInfo.name,
                email: holderInfo.email,
                cpfCnpj: holderInfo.document,  // ICreditCardHolderInfo.document → cpfCnpj
                postalCode: holderInfo.postalCode,
                addressNumber: holderInfo.addressNumber,
                ...(holderInfo.addressComplement !== undefined ? { addressComplement: holderInfo.addressComplement } : {}),
                ...(holderInfo.phone !== undefined ? { phone: holderInfo.phone } : {}),
                ...(holderInfo.mobilePhone !== undefined ? { mobilePhone: holderInfo.mobilePhone } : {})
            };
        }

        if (data.remoteIp) asaasData.remoteIp = data.remoteIp;

        const response = await this.client.post<AsaasSubscriptionResponse>('/subscriptions', asaasData);
        return this.fromAsaasSubscriptionResponse(response);
    }

    async getSubscription(subscriptionId: string): Promise<SubscriptionResponse | null> {
        try {
            const response = await this.client.get<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
            return this.fromAsaasSubscriptionResponse(response);
        } catch (error: any) {
            if (error.statusCode === 404) return null;
            throw error;
        }
    }

    async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        const response = await this.client.delete<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
        return this.fromAsaasSubscriptionResponse(response);
    }

    // ========================================================================
    // Private: Mappers (Asaas <-> Generic)
    // ========================================================================

    private toAsaasCustomerData(data: CreateCustomerData): Record<string, unknown> {
        const result: Record<string, unknown> = {
            name: data.name,
            cpfCnpj: data.document
        };

        if (data.email) result.email = data.email;
        if (data.phone) result.mobilePhone = data.phone.replace(/\D/g, '');
        if (data.externalReference) result.externalReference = data.externalReference;
        if (data.address?.postalCode) result.postalCode = data.address.postalCode;
        if (data.address?.street) result.address = data.address.street;
        if (data.address?.number) result.addressNumber = data.address.number;
        if (data.address?.neighborhood) result.province = data.address.neighborhood;

        return result;
    }

    private toAsaasUpdateCustomerData(data: UpdateCustomerData): Record<string, unknown> {
        const result: Record<string, unknown> = {};

        if (data.name) result.name = data.name;
        if (data.email) result.email = data.email;
        if (data.phone) result.mobilePhone = data.phone.replace(/\D/g, '');
        if (data.address?.postalCode) result.postalCode = data.address.postalCode;
        if (data.address?.street) result.address = data.address.street;
        if (data.address?.number) result.addressNumber = data.address.number;
        if (data.address?.neighborhood) result.province = data.address.neighborhood;

        return result;
    }

    private fromAsaasCustomerResponse(response: AsaasCustomerResponse): CustomerResponse {
        return {
            id: response.id,
            name: response.name,
            document: response.cpfCnpj,
            email: response.email ?? null,
            phone: response.mobilePhone ?? response.phone ?? null,
            mobilePhone: response.mobilePhone ?? null,
            externalReference: response.externalReference ?? null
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
            description: response.description ?? null,
            externalReference: response.externalReference ?? null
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

    // ========================================================================
    // Payment Methods (IPaymentGatewayOperations)
    // ========================================================================

    async createPayment(data: CreatePaymentData): Promise<PaymentResponse> {
        const asaasData: Record<string, unknown> = {
            customer: data.customerId,
            billingType: this.toAsaasBillingType(data.billingType),
            value: data.value,
            dueDate: data.dueDate
        };

        if (data.description) asaasData.description = data.description;
        if (data.externalReference) asaasData.externalReference = data.externalReference;

        const response = await this.client.post<AsaasPaymentResponse>('/payments', asaasData);
        return this.fromAsaasPaymentResponse(response);
    }

    async getPayment(paymentId: string): Promise<PaymentResponse | null> {
        try {
            const response = await this.client.get<AsaasPaymentResponse>(`/payments/${paymentId}`);
            return this.fromAsaasPaymentResponse(response);
        } catch (error: any) {
            if (error.statusCode === 404) return null;
            throw error;
        }
    }

    async resendPaymentNotification(paymentId: string): Promise<boolean> {
        try {
            await this.client.post(`/payments/${paymentId}/notifications`, {});
            return true;
        } catch (error: any) {
            console.error('Error resending payment notification:', error);
            return false;
        }
    }

    async receivePaymentManual(paymentId: string, paymentDate: string, value: number): Promise<PaymentResponse> {
        const response = await this.client.post<AsaasPaymentResponse>(
            `/payments/${paymentId}/receiveInCash`,
            {
                paymentDate,
                value
            }
        );
        return this.fromAsaasPaymentResponse(response);
    }

    async cancelPayment(paymentId: string): Promise<boolean> {
        const response = await this.client.delete<{ deleted: boolean; id: string }>(`/payments/${paymentId}`);
        return response.deleted === true;
    }

    private fromAsaasPaymentResponse(response: AsaasPaymentResponse): PaymentResponse {
        return {
            id: response.id,
            customerId: response.customer,
            billingType: this.fromAsaasBillingType(response.billingType),
            value: response.value,
            netValue: response.netValue || response.value,
            dueDate: response.dueDate,
            paymentDate: response.paymentDate || null,
            status: response.status,
            description: response.description || null,
            invoiceUrl: response.invoiceUrl || null,
            pixQrCodeUrl: response.pixQrCodeUrl || null,
            boletoUrl: response.bankSlipUrl || null,
            externalReference: response.externalReference || null
        };
    }
}

export default AsaasPaymentGateway;
