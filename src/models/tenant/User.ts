import { TenantRole } from './enums';

export interface User {
    id: string;
    tenantId: string;
    cpf?: string;
    email: string;
    password: string;
    name: string;
    phone: string;
    role: TenantRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
