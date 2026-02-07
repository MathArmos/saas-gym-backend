import { createHmac } from 'crypto';
import { IWellhubGateway } from '../interfaces/IWellhubGateway';
import { WellhubValidationResponse } from './types';

class MockWellhubGateway implements IWellhubGateway {
    private _shouldFail: boolean = false;
    private _validations: Array<{ gympassId: string; gymId: number }> = [];

    async validateCheckin(
        gympassId: string,
        gymId: number,
        _authToken: string
    ): Promise<WellhubValidationResponse> {
        this._validations.push({ gympassId, gymId });

        if (this._shouldFail) {
            throw new Error('Mock: Wellhub validation failed');
        }

        return {
            metadata: { total: 1, errors: 0 },
            results: {
                user: { gympass_id: gympassId },
                gym: { Id: gymId },
                validated_at: new Date().toISOString()
            }
        };
    }

    validateWebhookSignature(payload: any, signature: string, secret: string): boolean {
        const body = JSON.stringify(payload);
        const hmac = createHmac('sha1', secret);
        hmac.update(body);
        const calculatedSignature = hmac.digest('hex').toUpperCase();
        return calculatedSignature === signature;
    }

    setShouldFail(shouldFail: boolean): void {
        this._shouldFail = shouldFail;
    }

    getValidations(): Array<{ gympassId: string; gymId: number }> {
        return this._validations;
    }

    clear(): void {
        this._validations = [];
        this._shouldFail = false;
    }
}

export default MockWellhubGateway;
