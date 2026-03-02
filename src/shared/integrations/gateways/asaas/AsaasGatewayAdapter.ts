/**
 * Asaas Gateway Adapter
 * Implementa IPaymentGateway para o provider Asaas
 */

import {
    IPaymentGateway,
    GatewayProvider,
    IGatewayValidationResult,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse,
    CreateSubscriptionData,
    SubscriptionResponse,
    BillingType,
    PaymentCycle
} from '../../interfaces/IPaymentGateway';

import AsaasClient from '../../asaas/AsaasClient';
import {
    AsaasCustomerResponse,
    AsaasSubscriptionResponse,
    AsaasBillingType,
    AsaasCycle,
    CreateAsaasSubscriptionData,
    AsaasCreditCardHolderInfo
} from '../../asaas/types';

// Interface para resposta de /myAccount do Asaas
interface AsaasAccountResponse {
    id: string;
    name: string;
    email: string;
    cpfCnpj: string;
    company: string | null;
    tradingName: string | null;
}

class AsaasGatewayAdapter implements IPaymentGateway {
    readonly provider: GatewayProvider = 'ASAAS';
    private readonly client: AsaasClient;

    constructor(apiKey: string, environment: 'SANDBOX' | 'PRODUCTION' = 'SANDBOX') {
        const baseUrl = environment === 'PRODUCTION'
            ? 'https://api.asaas.com/v3'
            : 'https://api-sandbox.asaas.com/v3';

        this.client = new AsaasClient(apiKey, baseUrl);
    }

    // ========================================================================
    // VALIDAÇÃO DE CREDENCIAIS
    // ========================================================================

    async validateCredentials(): Promise<IGatewayValidationResult> {
        try {
            const account = await this.client.get<AsaasAccountResponse>('/myAccount');

            const result: IGatewayValidationResult = {
                isValid: true,
                accountEmail: account.email,
                accountId: account.id
            };

            // Adicionar accountName apenas se existir
            const accountName = account.name || account.company || account.tradingName;
            if (accountName) {
                result.accountName = accountName;
            }

            return result;
        } catch (error: any) {
            return {
                isValid: false,
                error: error.message || 'Falha ao validar credenciais do Asaas'
            };
        }
    }

    // ========================================================================
    // CUSTOMER
    // ========================================================================

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        const asaasData: Record<string, unknown> = {
            name: data.name,
            cpfCnpj: data.document,
            email: data.email,
            phone: data.phone,
            externalReference: data.externalReference
        };

        // Campos opcionais
        if (data.mobilePhone) asaasData.mobilePhone = data.mobilePhone;
        if (data.address?.postalCode) asaasData.postalCode = data.address.postalCode;
        if (data.address?.street) asaasData.address = data.address.street;
        if (data.address?.number) asaasData.addressNumber = data.address.number;
        if (data.address?.neighborhood) asaasData.province = data.address.neighborhood;

        const response = await this.client.post<AsaasCustomerResponse>('/customers', asaasData);

        // Asaas may deduplicate by email and return an existing customer without cpfCnpj.
        // Ensure the CPF is stored before attempting a credit card subscription.
        if (!response.cpfCnpj && data.document) {
            await this.client.put(`/customers/${response.id}`, { cpfCnpj: data.document });
            response.cpfCnpj = data.document;
        }

        return this.mapCustomerResponse(response);
    }

    async getCustomer(customerId: string): Promise<CustomerResponse | null> {
        try {
            const response = await this.client.get<AsaasCustomerResponse>(`/customers/${customerId}`);
            return this.mapCustomerResponse(response);
        } catch (error: any) {
            if (error.statusCode === 404) return null;
            throw error;
        }
    }

    async updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse> {
        const asaasData: Record<string, unknown> = {};

        if (data.name) asaasData.name = data.name;
        if (data.email) asaasData.email = data.email;
        if (data.phone) asaasData.phone = data.phone;
        if (data.mobilePhone) asaasData.mobilePhone = data.mobilePhone;
        if (data.address?.postalCode) asaasData.postalCode = data.address.postalCode;
        if (data.address?.street) asaasData.address = data.address.street;
        if (data.address?.number) asaasData.addressNumber = data.address.number;
        if (data.address?.neighborhood) asaasData.province = data.address.neighborhood;

        const response = await this.client.put<AsaasCustomerResponse>(`/customers/${customerId}`, asaasData);

        return this.mapCustomerResponse(response);
    }

    async deleteCustomer(customerId: string): Promise<{ deleted: boolean }> {
        await this.client.delete(`/customers/${customerId}`);
        return { deleted: true };
    }

    private mapCustomerResponse(response: AsaasCustomerResponse): CustomerResponse {
        return {
            id: response.id,
            name: response.name,
            document: response.cpfCnpj,
            email: response.email ?? null,
            phone: response.phone ?? null,
            mobilePhone: response.mobilePhone ?? null,
            externalReference: response.externalReference ?? null
        };
    }

    // ========================================================================
    // SUBSCRIPTION
    // ========================================================================

    async createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse> {
        // Asaas requires the customer to have CPF/CNPJ for credit card subscriptions.
        // Ensure it is set regardless of how the customer was created (new, deduplicated, or partial sync).
        if (data.billingType === 'CREDIT_CARD') {
            const customer = await this.client.get<AsaasCustomerResponse>(`/customers/${data.customerId}`);
            console.log('[DEBUG] Asaas customer cpfCnpj:', customer.cpfCnpj);
            console.log('[DEBUG] creditCardHolderInfo.document:', data.creditCardHolderInfo?.document);
            if (!customer.cpfCnpj && data.creditCardHolderInfo?.document) {
                console.log('[DEBUG] Updating customer CPF...');
                await this.client.put(`/customers/${data.customerId}`, {
                    cpfCnpj: data.creditCardHolderInfo.document
                });
            }
        }

        // Construir objeto base
        const asaasData: CreateAsaasSubscriptionData = {
            customer: data.customerId,
            billingType: this.mapBillingTypeToAsaas(data.billingType),
            value: data.value,
            cycle: this.mapCycleToAsaas(data.cycle),
            nextDueDate: data.startDate
        };

        // Adicionar campos opcionais apenas se definidos
        if (data.description) asaasData.description = data.description;
        if (data.externalReference) asaasData.externalReference = data.externalReference;

        // Dados do cartão de crédito
        if (data.billingType === 'CREDIT_CARD' && data.creditCard && data.creditCardHolderInfo) {
            asaasData.creditCard = {
                holderName: data.creditCard.holderName,
                number: data.creditCard.number,
                expiryMonth: data.creditCard.expiryMonth,
                expiryYear: data.creditCard.expiryYear,
                ccv: data.creditCard.cvv
            };

            // Construir holderInfo condicionalmente
            const holderInfo: AsaasCreditCardHolderInfo = {
                name: data.creditCardHolderInfo.name,
                email: data.creditCardHolderInfo.email,
                cpfCnpj: data.creditCardHolderInfo.document,
                postalCode: data.creditCardHolderInfo.postalCode,
                addressNumber: data.creditCardHolderInfo.addressNumber
            };

            if (data.creditCardHolderInfo.addressComplement !== undefined) {
                holderInfo.addressComplement = data.creditCardHolderInfo.addressComplement;
            }
            if (data.creditCardHolderInfo.phone !== undefined) {
                holderInfo.phone = data.creditCardHolderInfo.phone;
            }
            if (data.creditCardHolderInfo.mobilePhone !== undefined) {
                holderInfo.mobilePhone = data.creditCardHolderInfo.mobilePhone;
            }

            asaasData.creditCardHolderInfo = holderInfo;

            if (data.remoteIp) {
                asaasData.remoteIp = data.remoteIp;
            }
        }

        const response = await this.client.post<AsaasSubscriptionResponse>('/subscriptions', asaasData);

        return this.mapSubscriptionResponse(response);
    }

    async getSubscription(subscriptionId: string): Promise<SubscriptionResponse | null> {
        try {
            const response = await this.client.get<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
            return this.mapSubscriptionResponse(response);
        } catch (error: any) {
            if (error.statusCode === 404) return null;
            throw error;
        }
    }

    async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        const response = await this.client.delete<AsaasSubscriptionResponse>(`/subscriptions/${subscriptionId}`);
        return this.mapSubscriptionResponse(response);
    }

    private mapSubscriptionResponse(response: AsaasSubscriptionResponse): SubscriptionResponse {
        return {
            id: response.id,
            customerId: response.customer,
            billingType: this.mapBillingTypeFromAsaas(response.billingType),
            value: response.value,
            cycle: this.mapCycleFromAsaas(response.cycle),
            startDate: response.nextDueDate,
            status: response.status,
            description: response.description ?? null,
            externalReference: response.externalReference ?? null
        };
    }

    // ========================================================================
    // HELPERS - Mapeamento de tipos
    // ========================================================================

    private mapBillingTypeToAsaas(billingType: BillingType): AsaasBillingType {
        const mapping: Record<BillingType, AsaasBillingType> = {
            'PIX': 'PIX',
            'CREDIT_CARD': 'CREDIT_CARD',
            'BOLETO': 'BOLETO',
            'DEBIT': 'UNDEFINED',
            'OTHER': 'UNDEFINED'
        };
        return mapping[billingType];
    }

    private mapBillingTypeFromAsaas(billingType: AsaasBillingType): BillingType {
        const mapping: Record<AsaasBillingType, BillingType> = {
            'PIX': 'PIX',
            'CREDIT_CARD': 'CREDIT_CARD',
            'BOLETO': 'BOLETO',
            'UNDEFINED': 'OTHER'
        };
        return mapping[billingType];
    }

    private mapCycleToAsaas(cycle: PaymentCycle): AsaasCycle {
        // Mapeamento direto pois os valores são iguais
        return cycle as AsaasCycle;
    }

    private mapCycleFromAsaas(cycle: AsaasCycle): PaymentCycle {
        // Mapeamento direto pois os valores são iguais
        return cycle as PaymentCycle;
    }
}

export default AsaasGatewayAdapter;
