import { TenantRole } from './enums';

export interface User {
    id: string;
    tenantId: string;
    cpf: string | null;
    email: string;
    password: string;
    name: string;
    phone: string;
    role: TenantRole;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateUserData {
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone: string;
    cpf?: string;
    role?: TenantRole;
}

export interface UpdateUserData {
    email?: string;
    password?: string;
    name?: string;
    phone?: string;
    cpf?: string;
    role?: TenantRole;
    isActive?: boolean;
}

export type UserWithoutPassword = Omit<User, 'password'>;

// Input types for Service layer (from Controller validation)
export interface CreateUserInput {
    tenantId: string;
    email: string;
    password: string;
    name: string;
    phone: string;
    cpf?: string;
    role?: 'ADMIN' | 'MANAGER' | 'TRAINER' | 'RECEPTIONIST';
}

export interface UpdateUserInput {
    email?: string;
    password?: string;
    name?: string;
    phone?: string;
    cpf?: string;
    role?: 'ADMIN' | 'MANAGER' | 'TRAINER' | 'RECEPTIONIST';
}