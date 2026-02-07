import { WellhubUser, CreateWellhubUser, UpdateWellhubUser } from '../models/WellhubUser';

export interface IWellhubUserRepository {
    findByWellhubId(wellhubId: string, tenantId: string): Promise<WellhubUser | null>;
    findById(id: string, tenantId: string): Promise<WellhubUser | null>;
    findAll(tenantId: string): Promise<WellhubUser[]>;
    create(data: CreateWellhubUser): Promise<WellhubUser>;
    update(id: string, tenantId: string, data: UpdateWellhubUser): Promise<WellhubUser | null>;
}
