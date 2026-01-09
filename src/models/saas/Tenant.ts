import { TenantStatus } from './enums';

export interface Tenant {
    id: string;
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    asaasApiKey: string | null;
    isActive: boolean;
    status: TenantStatus;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateTenantData {
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    asaasApiKey?: string;
}

export interface UpdateTenantData {
    name?: string;
    email?: string;
    phone?: string;
    slug?: string;
    asaasApiKey?: string;
    isActive?: boolean;
    status?: TenantStatus;
}