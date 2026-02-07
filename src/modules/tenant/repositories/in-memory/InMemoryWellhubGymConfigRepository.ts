import { randomUUID } from 'crypto';
import { WellhubGymConfig, CreateWellhubGymConfig, UpdateWellhubGymConfig } from '../../models/WellhubGymConfig';
import { IWellhubGymConfigRepository } from '../IWellhubGymConfigRepository';

class InMemoryWellhubGymConfigRepository implements IWellhubGymConfigRepository {
    private configs: WellhubGymConfig[] = [];

    async create(data: CreateWellhubGymConfig): Promise<WellhubGymConfig> {
        const config: WellhubGymConfig = {
            id: randomUUID(),
            tenantId: data.tenantId,
            wellhubGymId: data.wellhubGymId,
            webhookSecret: data.webhookSecret || null,
            authToken: data.authToken || null,
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        this.configs.push(config);
        return config;
    }

    async findByTenantId(tenantId: string): Promise<WellhubGymConfig | null> {
        return this.configs.find(c => c.tenantId === tenantId) || null;
    }

    async findByWellhubGymId(wellhubGymId: number): Promise<WellhubGymConfig | null> {
        return this.configs.find(c => c.wellhubGymId === wellhubGymId) || null;
    }

    async update(tenantId: string, data: UpdateWellhubGymConfig): Promise<WellhubGymConfig | null> {
        const index = this.configs.findIndex(c => c.tenantId === tenantId);

        if (index === -1) {
            return null;
        }

        const current = this.configs[index]!;
        const updated: WellhubGymConfig = {
            ...current,
            wellhubGymId: data.wellhubGymId ?? current.wellhubGymId,
            webhookSecret: data.webhookSecret !== undefined ? (data.webhookSecret || null) : current.webhookSecret,
            authToken: data.authToken !== undefined ? (data.authToken || null) : current.authToken,
            isActive: data.isActive ?? current.isActive,
            updatedAt: new Date()
        };

        this.configs[index] = updated;
        return updated;
    }

    clear(): void {
        this.configs = [];
    }
}

export default InMemoryWellhubGymConfigRepository;
