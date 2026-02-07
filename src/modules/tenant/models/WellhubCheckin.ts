import { WellhubCheckinStatus } from './enums';

export interface WellhubCheckin {
    id: string;
    tenantId: string;
    wellhubUserId: string;
    wellhubGymId: number;
    productId: number | null;
    productDescription: string | null;
    status: WellhubCheckinStatus;
    errorMessage: string | null;
    webhookReceivedAt: Date;
    validatedAt: Date | null;
    createdAt: Date;
}

export type CreateWellhubCheckin = Pick<WellhubCheckin, 'tenantId' | 'wellhubUserId' | 'wellhubGymId'> & {
    productId?: number;
    productDescription?: string;
};
