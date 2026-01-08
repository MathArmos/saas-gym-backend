import { TenantStatus } from './enums';

export interface Tenant {
    id: string;
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    asaasApiKey?: string;
    isActive: boolean;
    status: TenantStatus;
    createdAt: Date;
    updatedAt: Date;
}