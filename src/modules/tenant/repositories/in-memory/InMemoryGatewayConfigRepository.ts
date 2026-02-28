/**
 * In-Memory Gateway Config Repository
 * Para testes sem banco de dados
 */

import {
    GatewayConfigModel,
    CreateGatewayConfigData,
    UpdateGatewayConfigData
} from '../../models/GatewayConfig';
import { IGatewayConfigRepository } from '../IGatewayConfigRepository';

export class InMemoryGatewayConfigRepository implements IGatewayConfigRepository {
    private configs: GatewayConfigModel[] = [];
    private idCounter = 1;

    async create(data: CreateGatewayConfigData): Promise<GatewayConfigModel> {
        const config: GatewayConfigModel = {
            id: `gateway-${this.idCounter++}`,
            tenantId: data.tenantId,
            provider: data.provider,
            apiKey: data.apiKey,
            environment: data.environment,
            webhookSecret: data.webhookSecret || null,
            accountName: null,
            accountEmail: null,
            accountId: null,
            isActive: true,
            connectedAt: new Date(),
            lastValidatedAt: null,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.configs.push(config);
        return config;
    }

    async findByTenantId(tenantId: string): Promise<GatewayConfigModel | null> {
        return this.configs.find(c => c.tenantId === tenantId) || null;
    }

    async findAllActive(): Promise<GatewayConfigModel[]> {
        return this.configs.filter(c => c.isActive);
    }

    async update(tenantId: string, data: UpdateGatewayConfigData): Promise<GatewayConfigModel> {
        const index = this.configs.findIndex(c => c.tenantId === tenantId);
        if (index === -1) {
            throw new Error('Gateway config not found');
        }

        const existing = this.configs[index];
        if (!existing) {
            throw new Error('Gateway config not found');
        }

        this.configs[index] = {
            ...existing,
            ...data,
            updatedAt: new Date()
        };

        return this.configs[index]!;
    }

    async updateValidation(
        tenantId: string,
        data: { accountName?: string; accountEmail?: string; accountId?: string }
    ): Promise<GatewayConfigModel> {
        const index = this.configs.findIndex(c => c.tenantId === tenantId);
        if (index === -1) {
            throw new Error('Gateway config not found');
        }

        const existing = this.configs[index];
        if (!existing) {
            throw new Error('Gateway config not found');
        }

        this.configs[index] = {
            ...existing,
            accountName: data.accountName ?? existing.accountName ?? null,
            accountEmail: data.accountEmail ?? existing.accountEmail ?? null,
            accountId: data.accountId ?? existing.accountId ?? null,
            lastValidatedAt: new Date(),
            updatedAt: new Date()
        };

        return this.configs[index]!;
    }

    async delete(tenantId: string): Promise<void> {
        const index = this.configs.findIndex(c => c.tenantId === tenantId);
        if (index !== -1) {
            this.configs.splice(index, 1);
        }
    }

    async exists(tenantId: string): Promise<boolean> {
        return this.configs.some(c => c.tenantId === tenantId);
    }

    // Método helper para testes
    clear(): void {
        this.configs = [];
        this.idCounter = 1;
    }
}
