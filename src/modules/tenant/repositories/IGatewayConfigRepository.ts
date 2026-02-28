/**
 * Interface do Repository de Gateway Config
 */

import {
    GatewayConfigModel,
    CreateGatewayConfigData,
    UpdateGatewayConfigData
} from '../models/GatewayConfig';

export interface IGatewayConfigRepository {
    create(data: CreateGatewayConfigData): Promise<GatewayConfigModel>;
    findByTenantId(tenantId: string): Promise<GatewayConfigModel | null>;
    findAllActive(): Promise<GatewayConfigModel[]>;
    update(tenantId: string, data: UpdateGatewayConfigData): Promise<GatewayConfigModel>;
    updateValidation(tenantId: string, accountInfo: {
        accountName?: string;
        accountEmail?: string;
        accountId?: string;
    }): Promise<GatewayConfigModel>;
    delete(tenantId: string): Promise<void>;
    exists(tenantId: string): Promise<boolean>;
}
