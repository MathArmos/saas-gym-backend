export interface Admin {
    id: string;
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone?: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}