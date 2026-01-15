export interface Tenant {
    id: string;
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    asaasApiKey: string | null;
    asaasCustomerId: string | null;
    postalCode: string | null;
    address: string | null;
    addressNumber: string | null;
    province: string | null;
    city: string | null;
    isActive: boolean;
    status: string;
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
    asaasCustomerId?: string;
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
    asaasApiKey?: string;
    asaasCustomerId?: string;
    postalCode?: string;
    address?: string;
    addressNumber?: string;
    province?: string;
    city?: string;
    isActive?: boolean;
    status?: string;
}
