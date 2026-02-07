export interface WellhubGymConfig {
    id: string;
    tenantId: string;
    wellhubGymId: number;
    webhookSecret: string | null;
    authToken: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}

export type CreateWellhubGymConfig = Pick<WellhubGymConfig, 'tenantId' | 'wellhubGymId'> & {
    webhookSecret?: string;
    authToken?: string;
};

export type UpdateWellhubGymConfig = Partial<Pick<WellhubGymConfig, 'wellhubGymId' | 'webhookSecret' | 'authToken' | 'isActive'>>;
