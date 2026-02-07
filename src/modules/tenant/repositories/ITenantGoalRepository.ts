import { TenantGoal, CreateTenantGoal, UpdateTenantGoal } from '../models/TenantGoal';

export interface ITenantGoalRepository {
    create(data: CreateTenantGoal): Promise<TenantGoal>;
    findAll(tenantId: string): Promise<TenantGoal[]>;
    findById(id: string, tenantId: string): Promise<TenantGoal | null>;
    findByYearMonth(tenantId: string, year: number, month: number): Promise<TenantGoal | null>;
    update(id: string, tenantId: string, data: UpdateTenantGoal): Promise<TenantGoal | null>;
    delete(id: string, tenantId: string): Promise<boolean>;
}
