export interface Modality {
    id: string;
    tenantId: string;
    name: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export interface CreateModalityData {
    tenantId: string;
    name: string;
}

export interface UpdateModalityData {
    name?: string;
    isActive?: boolean;
}