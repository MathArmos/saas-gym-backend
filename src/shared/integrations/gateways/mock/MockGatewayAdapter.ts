/**
 * Mock Gateway Adapter
 * Implementa IPaymentGateway para testes e desenvolvimento sem integração real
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

// Simula delays de rede
const simulateNetworkDelay = (ms: number = 100) =>
    new Promise(resolve => setTimeout(resolve, ms));

// Gera IDs únicos para mock
const generateMockId = (prefix: string) =>
    `${prefix}_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

class MockGatewayAdapter implements IPaymentGateway {
    readonly provider: GatewayProvider = 'MOCK';

    // Armazena dados em memória para simular persistência
    private customers: Map<string, CustomerResponse> = new Map();
    private subscriptions: Map<string, SubscriptionResponse> = new Map();

    // Configurações para simular diferentes cenários
    private shouldFailValidation: boolean = false;
    private shouldFailOnCreate: boolean = false;
    private networkDelayMs: number = 100;

    constructor(options?: {
        shouldFailValidation?: boolean;
        shouldFailOnCreate?: boolean;
        networkDelayMs?: number;
    }) {
        if (options?.shouldFailValidation) this.shouldFailValidation = options.shouldFailValidation;
        if (options?.shouldFailOnCreate) this.shouldFailOnCreate = options.shouldFailOnCreate;
        if (options?.networkDelayMs) this.networkDelayMs = options.networkDelayMs;
    }

    // ========================================================================
    // VALIDAÇÃO DE CREDENCIAIS
    // ========================================================================

    async validateCredentials(): Promise<IGatewayValidationResult> {
        await simulateNetworkDelay(this.networkDelayMs);

        if (this.shouldFailValidation) {
            return {
                isValid: false,
                error: 'Mock: Credenciais inválidas (modo de falha ativado)'
            };
        }

        return {
            isValid: true,
            accountName: 'Mock Account - Academia Exemplo Test',
            accountEmail: 'mock@test.com',
            accountId: 'mock_account_123'
        };
    }

    // ========================================================================
    // CUSTOMER
    // ========================================================================

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        await simulateNetworkDelay(this.networkDelayMs);

        if (this.shouldFailOnCreate) {
            throw new Error('Mock: Falha ao criar customer (modo de falha ativado)');
        }

        const customer: CustomerResponse = {
            id: generateMockId('cus'),
            name: data.name,
            document: data.document,
            email: data.email || null,
            phone: data.phone || null,
            mobilePhone: data.mobilePhone || null,
            externalReference: data.externalReference || null,
            createdAt: new Date()
        };

        this.customers.set(customer.id, customer);
        return customer;
    }

    async getCustomer(customerId: string): Promise<CustomerResponse | null> {
        await simulateNetworkDelay(this.networkDelayMs);
        return this.customers.get(customerId) || null;
    }

    async updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse> {
        await simulateNetworkDelay(this.networkDelayMs);

        const customer = this.customers.get(customerId);
        if (!customer) {
            const error = new Error('Customer não encontrado') as any;
            error.statusCode = 404;
            throw error;
        }

        const updated: CustomerResponse = {
            ...customer,
            name: data.name || customer.name,
            email: data.email !== undefined ? data.email : customer.email,
            phone: data.phone !== undefined ? data.phone : customer.phone,
            mobilePhone: data.mobilePhone !== undefined ? data.mobilePhone : customer.mobilePhone
        };

        this.customers.set(customerId, updated);
        return updated;
    }

    async deleteCustomer(customerId: string): Promise<{ deleted: boolean }> {
        await simulateNetworkDelay(this.networkDelayMs);

        const existed = this.customers.has(customerId);
        this.customers.delete(customerId);

        return { deleted: existed };
    }

    // ========================================================================
    // SUBSCRIPTION
    // ========================================================================

    async createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse> {
        await simulateNetworkDelay(this.networkDelayMs);

        if (this.shouldFailOnCreate) {
            throw new Error('Mock: Falha ao criar subscription (modo de falha ativado)');
        }

        // Valida se customer existe
        const customer = this.customers.get(data.customerId);
        if (!customer) {
            throw new Error('Mock: Customer não encontrado para criar subscription');
        }

        // Simula validação de cartão de crédito
        if (data.billingType === 'CREDIT_CARD') {
            if (!data.creditCard || !data.creditCardHolderInfo) {
                throw new Error('Mock: Dados do cartão de crédito são obrigatórios');
            }

            // Simula cartão recusado se número começar com "0000"
            if (data.creditCard.number.startsWith('0000')) {
                throw new Error('Mock: Cartão recusado pela operadora');
            }
        }

        const subscription: SubscriptionResponse = {
            id: generateMockId('sub'),
            customerId: data.customerId,
            billingType: data.billingType,
            value: data.value,
            cycle: data.cycle,
            startDate: data.startDate,
            status: 'ACTIVE',
            description: data.description || null,
            externalReference: data.externalReference || null,
            createdAt: new Date()
        };

        this.subscriptions.set(subscription.id, subscription);
        return subscription;
    }

    async getSubscription(subscriptionId: string): Promise<SubscriptionResponse | null> {
        await simulateNetworkDelay(this.networkDelayMs);
        return this.subscriptions.get(subscriptionId) || null;
    }

    async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        await simulateNetworkDelay(this.networkDelayMs);

        const subscription = this.subscriptions.get(subscriptionId);
        if (!subscription) {
            const error = new Error('Subscription não encontrada') as any;
            error.statusCode = 404;
            throw error;
        }

        const cancelled: SubscriptionResponse = {
            ...subscription,
            status: 'CANCELLED'
        };

        this.subscriptions.set(subscriptionId, cancelled);
        return cancelled;
    }

    // ========================================================================
    // HELPERS PARA TESTES
    // ========================================================================

    /**
     * Limpa todos os dados do mock
     */
    reset(): void {
        this.customers.clear();
        this.subscriptions.clear();
    }

    /**
     * Configura modo de falha para testes de erro
     */
    setFailureMode(options: {
        validation?: boolean;
        create?: boolean;
    }): void {
        if (options.validation !== undefined) this.shouldFailValidation = options.validation;
        if (options.create !== undefined) this.shouldFailOnCreate = options.create;
    }

    /**
     * Retorna todos os customers criados (para debug)
     */
    getAllCustomers(): CustomerResponse[] {
        return Array.from(this.customers.values());
    }

    /**
     * Retorna todas as subscriptions criadas (para debug)
     */
    getAllSubscriptions(): SubscriptionResponse[] {
        return Array.from(this.subscriptions.values());
    }
}

export default MockGatewayAdapter;
