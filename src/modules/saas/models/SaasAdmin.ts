import { SaasRole } from "@prisma/client";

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
    email?: string | undefined;
    password?: string | undefined;
    name?: string | undefined;
    role?: SaasRole | undefined;
    isActive?: boolean | undefined;
}