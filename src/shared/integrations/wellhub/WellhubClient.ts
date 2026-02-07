import { createHmac } from 'crypto';
import { IWellhubGateway } from '../interfaces/IWellhubGateway';
import { WellhubValidationResponse, WellhubEnvironment } from './types';

const BASE_URLS: Record<WellhubEnvironment, string> = {
    SANDBOX: 'https://apitesting.partners.gympass.com',
    PRODUCTION: 'https://api.partners.gympass.com'
};

const RETRY_DELAYS = [1000, 3000, 5000];
const VALIDATION_TIMEOUT = 5000;

class WellhubClient implements IWellhubGateway {
    private readonly baseUrl: string;

    constructor(private readonly environment: WellhubEnvironment = 'SANDBOX') {
        this.baseUrl = BASE_URLS[environment];
    }

    async validateCheckin(
        gympassId: string,
        gymId: number,
        authToken: string
    ): Promise<WellhubValidationResponse> {
        let lastError: Error | null = null;

        for (let attempt = 0; attempt <= RETRY_DELAYS.length; attempt++) {
            try {
                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), VALIDATION_TIMEOUT);

                const response = await fetch(`${this.baseUrl}/access/v1/validate`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${authToken}`,
                        'X-Gym-Id': gymId.toString(),
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ gympass_id: gympassId }),
                    signal: controller.signal
                });

                clearTimeout(timeout);

                if (!response.ok) {
                    const status = response.status;

                    if (status >= 500 && status < 600 && attempt < RETRY_DELAYS.length) {
                        lastError = new Error(`Wellhub API error: ${status}`);
                        await this.sleep(RETRY_DELAYS[attempt]!);
                        continue;
                    }

                    const errorBody = await response.text();
                    throw new Error(`Wellhub validation failed (${status}): ${errorBody}`);
                }

                return await response.json() as WellhubValidationResponse;
            } catch (error: any) {
                if (error.name === 'AbortError') {
                    lastError = new Error('Wellhub validation timeout');
                    if (attempt < RETRY_DELAYS.length) {
                        await this.sleep(RETRY_DELAYS[attempt]!);
                        continue;
                    }
                }

                if (error.message?.includes('Wellhub validation failed')) {
                    throw error;
                }

                lastError = error;
                if (attempt < RETRY_DELAYS.length) {
                    await this.sleep(RETRY_DELAYS[attempt]!);
                    continue;
                }
            }
        }

        throw lastError || new Error('Wellhub validation failed after retries');
    }

    validateWebhookSignature(payload: any, signature: string, secret: string): boolean {
        const body = JSON.stringify(payload);
        const hmac = createHmac('sha1', secret);
        hmac.update(body);
        const calculatedSignature = hmac.digest('hex').toUpperCase();
        return calculatedSignature === signature;
    }

    private sleep(ms: number): Promise<void> {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

export default WellhubClient;
