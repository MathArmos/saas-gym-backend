/**
 * Gateway Config Service
 * Gerencia configurações de gateway de pagamento dos Tenants
 */

import { IGatewayConfigRepository } from '../repositories/IGatewayConfigRepository';
import {
    GatewayConfigResponse,
    ConnectGatewayData,
    UpdateGatewayConfigData,
    CreateGatewayConfigData
} from '../models/GatewayConfig';
import PaymentGatewayFactory from '../../../shared/integrations/gateways/PaymentGatewayFactory';
import { AppError } from '../../../shared/errors';

class GatewayConfigService {
    private repository: IGatewayConfigRepository;

    constructor(repository: IGatewayConfigRepository) {
        this.repository = repository;
    }

    /**
     * Conecta um gateway de pagamento ao tenant
     * Valida as credenciais antes de salvar
     */
    async connectGateway(data: ConnectGatewayData): Promise<GatewayConfigResponse> {
        // Verifica se já existe configuração
        const existing = await this.repository.findByTenantId(data.tenantId);
        if (existing) {
            throw new AppError('Tenant já possui um gateway conectado. Use disconnect primeiro.', 400);
        }

        // Verifica se o provider está disponível
        if (!PaymentGatewayFactory.isProviderAvailable(data.provider)) {
            throw new AppError(`Provider ${data.provider} não está disponível no momento.`, 400);
        }

        // Cria instância do gateway e valida credenciais
        const gateway = PaymentGatewayFactory.create({
            provider: data.provider,
            apiKey: data.apiKey,
            environment: data.environment
        });

        const validation = await gateway.validateCredentials();

        if (!validation.isValid) {
            throw new AppError(
                `Credenciais inválidas: ${validation.error || 'Falha na validação'}`,
                400
            );
        }

        // Construir objeto de criação condicionalmente
        const createData: CreateGatewayConfigData = {
            tenantId: data.tenantId,
            provider: data.provider,
            apiKey: data.apiKey,
            environment: data.environment
        };

        if (data.webhookSecret) {
            createData.webhookSecret = data.webhookSecret;
        }

        // Salva configuração com dados da conta validada
        const config = await this.repository.create(createData);

        // Construir objeto de validação condicionalmente
        const validationData: { accountName?: string; accountEmail?: string; accountId?: string } = {};
        if (validation.accountName) validationData.accountName = validation.accountName;
        if (validation.accountEmail) validationData.accountEmail = validation.accountEmail;
        if (validation.accountId) validationData.accountId = validation.accountId;

        // Atualiza com informações da conta
        const updatedConfig = await this.repository.updateValidation(data.tenantId, validationData);

        return this.mapToResponse(updatedConfig);
    }

    /**
     * Obtém configuração do gateway do tenant
     */
    async getGatewayConfig(tenantId: string): Promise<GatewayConfigResponse | null> {
        const config = await this.repository.findByTenantId(tenantId);
        return config ? this.mapToResponse(config) : null;
    }

    /**
     * Atualiza configuração do gateway
     */
    async updateGatewayConfig(tenantId: string, data: UpdateGatewayConfigData): Promise<GatewayConfigResponse> {
        const existing = await this.repository.findByTenantId(tenantId);
        if (!existing) {
            throw new AppError('Nenhum gateway conectado para este tenant.', 404);
        }

        // Se está atualizando a apiKey, valida novamente
        if (data.apiKey) {
            const gateway = PaymentGatewayFactory.create({
                provider: existing.provider,
                apiKey: data.apiKey,
                environment: data.environment || existing.environment
            });

            const validation = await gateway.validateCredentials();
            if (!validation.isValid) {
                throw new AppError(
                    `Credenciais inválidas: ${validation.error || 'Falha na validação'}`,
                    400
                );
            }

            // Atualiza e revalida
            await this.repository.update(tenantId, data);

            // Construir objeto de validação condicionalmente
            const validationData: { accountName?: string; accountEmail?: string; accountId?: string } = {};
            if (validation.accountName) validationData.accountName = validation.accountName;
            if (validation.accountEmail) validationData.accountEmail = validation.accountEmail;
            if (validation.accountId) validationData.accountId = validation.accountId;

            const updatedConfig = await this.repository.updateValidation(tenantId, validationData);

            return this.mapToResponse(updatedConfig);
        }

        const updatedConfig = await this.repository.update(tenantId, data);
        return this.mapToResponse(updatedConfig);
    }

    /**
     * Revalida credenciais do gateway
     */
    async revalidateGateway(tenantId: string): Promise<GatewayConfigResponse> {
        const config = await this.repository.findByTenantId(tenantId);
        if (!config) {
            throw new AppError('Nenhum gateway conectado para este tenant.', 404);
        }

        const gateway = PaymentGatewayFactory.create({
            provider: config.provider,
            apiKey: config.apiKey,
            environment: config.environment
        });

        const validation = await gateway.validateCredentials();

        if (!validation.isValid) {
            // Desativa o gateway se as credenciais forem inválidas
            await this.repository.update(tenantId, { isActive: false });
            throw new AppError(
                `Credenciais inválidas: ${validation.error || 'Falha na revalidação'}`,
                400
            );
        }

        // Construir objeto de validação condicionalmente
        const validationData: { accountName?: string; accountEmail?: string; accountId?: string } = {};
        if (validation.accountName) validationData.accountName = validation.accountName;
        if (validation.accountEmail) validationData.accountEmail = validation.accountEmail;
        if (validation.accountId) validationData.accountId = validation.accountId;

        const updatedConfig = await this.repository.updateValidation(tenantId, validationData);

        return this.mapToResponse(updatedConfig);
    }

    /**
     * Desconecta gateway do tenant
     */
    async disconnectGateway(tenantId: string): Promise<{ disconnected: boolean }> {
        const exists = await this.repository.exists(tenantId);
        if (!exists) {
            throw new AppError('Nenhum gateway conectado para este tenant.', 404);
        }

        await this.repository.delete(tenantId);
        return { disconnected: true };
    }

    /**
     * Verifica se tenant possui gateway conectado e ativo
     */
    async hasActiveGateway(tenantId: string): Promise<boolean> {
        const config = await this.repository.findByTenantId(tenantId);
        return config !== null && config.isActive;
    }

    /**
     * Retorna lista de providers disponíveis
     */
    getAvailableProviders() {
        return PaymentGatewayFactory.getAvailableProviders();
    }

    private mapToResponse(config: any): GatewayConfigResponse {
        return {
            id: config.id,
            tenantId: config.tenantId,
            provider: config.provider,
            environment: config.environment,
            accountName: config.accountName,
            accountEmail: config.accountEmail,
            accountId: config.accountId,
            isActive: config.isActive,
            connectedAt: config.connectedAt,
            lastValidatedAt: config.lastValidatedAt
            // Nota: apiKey nunca é retornado
        };
    }
}

export default GatewayConfigService;
