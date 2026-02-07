import { WellhubCheckin, CreateWellhubCheckin } from '../models/WellhubCheckin';
import { WellhubCheckinStatus } from '../models/enums';

export interface WellhubCheckinFilters {
    status?: WellhubCheckinStatus;
    wellhubUserId?: string;
    startDate?: Date;
    endDate?: Date;
}

export interface IWellhubCheckinRepository {
    create(data: CreateWellhubCheckin): Promise<WellhubCheckin>;
    findById(id: string, tenantId: string): Promise<WellhubCheckin | null>;
    findAll(tenantId: string, filters?: WellhubCheckinFilters): Promise<WellhubCheckin[]>;
    markAsValidated(id: string, tenantId: string): Promise<WellhubCheckin | null>;
    markAsFailed(id: string, tenantId: string, errorMessage: string): Promise<WellhubCheckin | null>;
}
