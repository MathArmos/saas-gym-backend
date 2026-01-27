import { SaasRole, TenantRole } from '@prisma/client';

export type UserType = 'saas_admin' | 'admin' | 'user';

export interface JWTPayload {
    sub: string;
    email: string;
    role: SaasRole | TenantRole;
    userType: UserType;
    tenantId?: string;
}

export interface AuthenticatedUser extends JWTPayload {
    iat: number;
    exp: number;
}

export interface LoginRequest {
    email: string;
    password: string;
    userType: UserType;
    tenantSlug?: string;
}

export interface LoginResponse {
    accessToken: string;
    user: {
        id: string;
        email: string;
        name: string;
        role: string;
        userType: UserType;
        tenantId?: string;
    };
}
