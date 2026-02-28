/**
 * Prisma Repository para Gateway Config
 */

import { PrismaClient } from '@prisma/client';
import { IGatewayConfigRepository } from './IGatewayConfigRepository';
import {
    GatewayConfigModel,
    CreateGatewayConfigData,
    UpdateGatewayConfigData
} from '../models/GatewayConfig';
import { GatewayProvider, GatewayEnvironment } from '../../../shared/integrations/interfaces/IPaymentGateway';

class PrismaGatewayConfigRepository implements IGatewayConfigRepository {
    private prisma: PrismaClient;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
    }

    async create(data: CreateGatewayConfigData): Promise<GatewayConfigModel> {
        // Construir objeto de dados condicionalmente para evitar undefined
        const createData: {
            tenantId: string;
            provider: GatewayProvider;
            apiKey: string;
            environment: GatewayEnvironment;
            webhookSecret?: string;
        } = {
            tenantId: data.tenantId,
            provider: data.provider,
            apiKey: data.apiKey,
            environment: data.environment
        };

        if (data.webhookSecret) {
            createData.webhookSecret = data.webhookSecret;
        }

        const config = await this.prisma.tenantGatewayConfig.create({
            data: createData
        });

        return this.mapToModel(config);
    }

    async findByTenantId(tenantId: string): Promise<GatewayConfigModel | null> {
        const config = await this.prisma.tenantGatewayConfig.findUnique({
            where: { tenantId }
        });

        return config ? this.mapToModel(config) : null;
    }

    async findAllActive(): Promise<GatewayConfigModel[]> {
        const configs = await this.prisma.tenantGatewayConfig.findMany({
            where: { isActive: true }
        });
        return configs.map(c => this.mapToModel(c));
    }

    async update(tenantId: string, data: UpdateGatewayConfigData): Promise<GatewayConfigModel> {
        const updateData: Record<string, unknown> = {};

        if (data.apiKey !== undefined) updateData.apiKey = data.apiKey;
        if (data.environment !== undefined) updateData.environment = data.environment;
        if (data.webhookSecret !== undefined) updateData.webhookSecret = data.webhookSecret;
        if (data.isActive !== undefined) updateData.isActive = data.isActive;

        const config = await this.prisma.tenantGatewayConfig.update({
            where: { tenantId },
            data: updateData
        });

        return this.mapToModel(config);
    }

    async updateValidation(tenantId: string, accountInfo: {
        accountName?: string;
        accountEmail?: string;
        accountId?: string;
    }): Promise<GatewayConfigModel> {
        // Construir objeto de dados condicionalmente para evitar undefined
        const updateData: {
            lastValidatedAt: Date;
            accountName?: string;
            accountEmail?: string;
            accountId?: string;
        } = {
            lastValidatedAt: new Date()
        };

        if (accountInfo.accountName) {
            updateData.accountName = accountInfo.accountName;
        }
        if (accountInfo.accountEmail) {
            updateData.accountEmail = accountInfo.accountEmail;
        }
        if (accountInfo.accountId) {
            updateData.accountId = accountInfo.accountId;
        }

        const config = await this.prisma.tenantGatewayConfig.update({
            where: { tenantId },
            data: updateData
        });

        return this.mapToModel(config);
    }

    async delete(tenantId: string): Promise<void> {
        await this.prisma.tenantGatewayConfig.delete({
            where: { tenantId }
        });
    }

    async exists(tenantId: string): Promise<boolean> {
        const count = await this.prisma.tenantGatewayConfig.count({
            where: { tenantId }
        });
        return count > 0;
    }

    private mapToModel(config: any): GatewayConfigModel {
        return {
            id: config.id,
            tenantId: config.tenantId,
            provider: config.provider as GatewayProvider,
            apiKey: config.apiKey,
            environment: config.environment as GatewayEnvironment,
            webhookSecret: config.webhookSecret,
            accountName: config.accountName,
            accountEmail: config.accountEmail,
            accountId: config.accountId,
            isActive: config.isActive,
            connectedAt: config.connectedAt,
            lastValidatedAt: config.lastValidatedAt,
            createdAt: config.createdAt,
            updatedAt: config.updatedAt
        };
    }
}

export default PrismaGatewayConfigRepository;
