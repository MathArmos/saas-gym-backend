export interface SaasAdmin {
    id: string;
    email: string;
    password: string;
    name: string;
    role: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasAdminData {
    email: string;
    password: string;
    name: string;
    role: string;
}

export interface UpdateSaasAdminData {
    email?: string;
    password?: string;
    name?: string;
    role?: string;
    isActive?: boolean;
}
