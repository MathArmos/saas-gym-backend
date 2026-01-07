export interface Tenant {
    id: string;
    addressId: string;
    cnpj: string;
    name: string;
    email: string;
    phone: string;
    slug: string;
    asaasApiKey?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}