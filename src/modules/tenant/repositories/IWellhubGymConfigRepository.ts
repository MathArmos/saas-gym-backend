import { WellhubGymConfig, CreateWellhubGymConfig, UpdateWellhubGymConfig } from '../models/WellhubGymConfig';

export interface IWellhubGymConfigRepository {
    create(data: CreateWellhubGymConfig): Promise<WellhubGymConfig>;
    findByTenantId(tenantId: string): Promise<WellhubGymConfig | null>;
    findByWellhubGymId(wellhubGymId: number): Promise<WellhubGymConfig | null>;
    update(tenantId: string, data: UpdateWellhubGymConfig): Promise<WellhubGymConfig | null>;
}
