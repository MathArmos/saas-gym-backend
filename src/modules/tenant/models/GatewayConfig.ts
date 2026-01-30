/**
 * Gateway Config Model
 * Interface para configuração de gateway de pagamento do Tenant
 */

import { GatewayProvider, GatewayEnvironment } from '../../../shared/integrations/interfaces/IPaymentGateway';

export interface GatewayConfigModel {
    id: string;
    tenantId: string;
    provider: GatewayProvider;
    apiKey: string;           // Criptografado
    environment: GatewayEnvironment;
    webhookSecret?: string | null;
    accountName?: string | null;
    accountEmail?: string | null;
    accountId?: string | null;
    isActive: boolean;
    connectedAt: Date;
    lastValidatedAt?: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateGatewayConfigData {
    tenantId: string;
    provider: GatewayProvider;
    apiKey: string;
    environment: GatewayEnvironment;
    webhookSecret?: string;
}

export interface UpdateGatewayConfigData {
    apiKey?: string;
    environment?: GatewayEnvironment;
    webhookSecret?: string;
    isActive?: boolean;
}

export interface GatewayConfigResponse {
    id: string;
    tenantId: string;
    provider: GatewayProvider;
    environment: GatewayEnvironment;
    accountName: string | null;
    accountEmail: string | null;
    accountId: string | null;
    isActive: boolean;
    connectedAt: Date;
    lastValidatedAt: Date | null;
    // Nota: apiKey nunca é retornado por segurança
}

export interface ConnectGatewayData {
    tenantId: string;
    provider: GatewayProvider;
    apiKey: string;
    environment: GatewayEnvironment;
    webhookSecret?: string;
}
