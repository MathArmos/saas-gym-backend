export type WellhubEnvironment = 'SANDBOX' | 'PRODUCTION';

export interface WellhubClientConfig {
    authToken: string;
    gymId: number;
    environment: WellhubEnvironment;
}

export interface WellhubWebhookPayload {
    event_type: string;
    event_data: {
        user: {
            unique_token: string;
            first_name: string;
            last_name: string;
            email?: string;
            phone_number?: string;
        };
        location?: {
            lat: number;
            lon: number;
        };
        gym: {
            id: number;
            title?: string;
            product?: {
                id: number;
                description: string;
            };
        };
        timestamp: number;
    };
}

export interface WellhubValidateRequest {
    gympass_id: string;
}

export interface WellhubValidationResponse {
    metadata: {
        total: number;
        errors: number;
    };
    results: {
        user: {
            gympass_id: string;
        };
        gym: {
            Id: number;
            product?: {
                Id: number;
                description: string;
            };
        };
        validated_at: string;
    };
}

export interface WellhubErrorResponse {
    error: string;
    message: string;
    status: number;
}
