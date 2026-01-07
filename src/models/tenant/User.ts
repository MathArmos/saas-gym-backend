export interface User {
    id: string;
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone?: string;
    role: string; // TenantRole
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
