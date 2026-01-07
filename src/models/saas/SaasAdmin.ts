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
