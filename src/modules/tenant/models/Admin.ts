import { TenantRole } from './enums';

export interface Admin {
    id: string;
    tenantId: string;
    cpf: string | null;
    email: string;
    password: string;
    name: string;
    phone: string;
    role: TenantRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// Admin sem password para retorno em APIs
export interface AdminWithoutPassword {
    id: string;
    tenantId: string;
    cpf: string | null;
    email: string;
    name: string;
    phone: string;
    role: TenantRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateAdminData {
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone: string;
    cpf?: string;
    role?: TenantRole;
}

export interface UpdateAdminData {
    email?: string;
    password?: string;
    name?: string;
    phone?: string;
    cpf?: string;
    role?: TenantRole;
    isActive?: boolean;
}