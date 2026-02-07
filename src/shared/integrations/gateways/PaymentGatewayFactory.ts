/**
 * Payment Gateway Factory
 * Cria instâncias do gateway de pagamento baseado no provider configurado
 */

import { IPaymentGateway, IPaymentGatewayOperations, GatewayProvider, GatewayEnvironment } from '../interfaces/IPaymentGateway';
import AsaasGatewayAdapter from './asaas/AsaasGatewayAdapter';
import MockGatewayAdapter from './mock/MockGatewayAdapter';
import { AsaasClient, AsaasPaymentGateway } from '../asaas';

export interface GatewayConfig {
    provider: GatewayProvider;
    apiKey: string;
    environment: GatewayEnvironment;
}

class PaymentGatewayFactory {
    /**
     * Cria uma instância do gateway de pagamento baseado na configuração
     * @param config - Configuração do gateway (provider, apiKey, environment)
     * @returns Instância do gateway implementando IPaymentGateway
     */
    static create(config: GatewayConfig): IPaymentGateway {
        const { provider, apiKey, environment } = config;

        switch (provider) {
            case 'ASAAS':
                return new AsaasGatewayAdapter(apiKey, environment);

            case 'MOCK':
                // Mock gateway para testes - ignora apiKey e environment
                return new MockGatewayAdapter();

            case 'STRIPE':
                // TODO: Implementar StripeGatewayAdapter quando necessário
                throw new Error('Stripe gateway ainda não implementado. Contribuições são bem-vindas!');

            case 'PAGSEGURO':
                // TODO: Implementar PagSeguroGatewayAdapter quando necessário
                throw new Error('PagSeguro gateway ainda não implementado. Contribuições são bem-vindas!');

            default:
                throw new Error(`Provider de gateway não suportado: ${provider}`);
        }
    }

    /**
     * Cria uma instância do gateway para operações de pagamento (cobranças avulsas)
     * @param config - Configuração do gateway (provider, apiKey, environment)
     * @returns Instância implementando IPaymentGatewayOperations
     */
    static createPaymentOperations(config: GatewayConfig): IPaymentGatewayOperations {
        const { provider, apiKey, environment } = config;

        switch (provider) {
            case 'ASAAS': {
                const baseUrl = environment === 'PRODUCTION'
                    ? 'https://api.asaas.com/v3'
                    : 'https://api-sandbox.asaas.com/v3';
                const client = new AsaasClient(apiKey, baseUrl);
                return new AsaasPaymentGateway(client);
            }

            case 'MOCK':
                // Mock retorna o mesmo adapter que implementa ambas interfaces
                return new MockGatewayAdapter() as unknown as IPaymentGatewayOperations;

            default:
                throw new Error(`Provider de gateway não suportado para operações de pagamento: ${provider}`);
        }
    }

    /**
     * Cria uma instância mock do gateway para testes com opções avançadas
     * @param options - Opções de configuração do mock (simular falhas, delays, etc)
     * @returns Instância do MockGatewayAdapter
     */
    static createMock(options?: {
        shouldFailValidation?: boolean;
        shouldFailOnCreate?: boolean;
        networkDelayMs?: number;
    }): MockGatewayAdapter {
        return new MockGatewayAdapter(options);
    }

    /**
     * Verifica se um provider está disponível/implementado
     * @param provider - Provider a verificar
     * @returns true se o provider está implementado
     */
    static isProviderAvailable(provider: GatewayProvider): boolean {
        const availableProviders: GatewayProvider[] = ['ASAAS', 'MOCK'];
        return availableProviders.includes(provider);
    }

    /**
     * Retorna lista de providers disponíveis
     * @returns Array de providers implementados
     */
    static getAvailableProviders(): { provider: GatewayProvider; name: string; available: boolean; description: string }[] {
        return [
            { provider: 'ASAAS', name: 'Asaas', available: true, description: 'Gateway de pagamento brasileiro' },
            { provider: 'MOCK', name: 'Mock (Testes)', available: true, description: 'Simulador para desenvolvimento e testes' },
            { provider: 'STRIPE', name: 'Stripe', available: false, description: 'Gateway internacional (em breve)' },
            { provider: 'PAGSEGURO', name: 'PagSeguro', available: false, description: 'Gateway brasileiro (em breve)' }
        ];
    }
}

export default PaymentGatewayFactory;
