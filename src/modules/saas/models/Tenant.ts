import { TenantStatus } from "@prisma/client";

export interface Tenant {
    id: string;
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    gatewayApiKey: string | null;
    gatewayCustomerId: string | null;
    postalCode: string | null;
    address: string | null;
    addressNumber: string | null;
    province: string | null;
    city: string | null;
    status: TenantStatus;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateTenantData {
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    gatewayApiKey?: string;
    gatewayCustomerId?: string;
    postalCode?: string;
    address?: string;
    addressNumber?: string;
    province?: string;
    city?: string;
}

export interface UpdateTenantData {
    name?: string;
    email?: string;
    phone?: string;
    slug?: string;
    gatewayApiKey?: string;
    gatewayCustomerId?: string;
    postalCode?: string;
    address?: string;
    addressNumber?: string;
    province?: string;
    city?: string;
    status?: TenantStatus;
}

// Input types for Service layer (from Controller validation)
export interface CreateTenantInput {
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
}

export interface UpdateTenantInput {
    name?: string;
    email?: string;
    phone?: string;
    slug?: string;
    gatewayApiKey?: string;
    status?: 'ACTIVE' | 'SUSPENDED' | 'CANCELLED';
}
