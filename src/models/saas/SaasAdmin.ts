import { SaasRole } from './enums';

export interface SaasAdmin {
    id: string;
    email: string;
    password: string;
    name: string;
    role: SaasRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateSaasAdminData {
    email: string;
    password: string;
    name: string;
    role: SaasRole;
}

export interface UpdateSaasAdminData {
    email?: string;
    password?: string;
    name?: string;
    role?: SaasRole;
}


