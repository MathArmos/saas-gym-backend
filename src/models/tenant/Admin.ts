import { TenantRole } from '../enums';

export interface Admin {
    id: string;
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone: string;
    role: TenantRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}