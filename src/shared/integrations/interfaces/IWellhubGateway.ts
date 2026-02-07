import { WellhubValidationResponse } from '../wellhub/types';

export interface IWellhubGateway {
    validateCheckin(gympassId: string, gymId: number, authToken: string): Promise<WellhubValidationResponse>;
    validateWebhookSignature(payload: any, signature: string, secret: string): boolean;
}
