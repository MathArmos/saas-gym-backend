import { AsaasErrorResponse } from './types';
import {
    PaymentGatewayError,
    PaymentGatewayNotFoundError,
    PaymentGatewayBadRequestError,
    PaymentGatewayUnauthorizedError,
    PaymentGatewayRateLimitError,
    PaymentGatewayUnknownError
} from '../interfaces'; // Adjusted path to interfaces



class AsaasClient {
    private readonly apiKey: string;
    private readonly baseUrl: string;

    constructor(apiKey: string, baseUrl?: string) {
        if (!apiKey) {
            throw new Error('Asaas API key is required');
        }

        this.apiKey = apiKey;
        this.baseUrl = baseUrl || process.env.ASAAS_API_URL || 'https://api-sandbox.asaas.com/v3';
    }

    async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
        const url = `${this.baseUrl}${endpoint}`;

        try {
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    'access_token': this.apiKey,
                    ...options.headers
                }
            });

            const responseBody = await response.json();

            if (!response.ok) {
                const errorData = responseBody as AsaasErrorResponse;
                const errorMessage = errorData.errors?.[0]?.description || `Asaas API error: ${response.status}`;

                // Log the full error response for debugging
                console.error(`Asaas API Error [${response.status}] for ${endpoint}:`, JSON.stringify(errorData, null, 2));

                switch (response.status) {
                    case 400:
                        throw new PaymentGatewayBadRequestError(errorMessage, errorData);
                    case 401:
                    case 403:
                        throw new PaymentGatewayUnauthorizedError(errorMessage, errorData);
                    case 404:
                        throw new PaymentGatewayNotFoundError(errorMessage, errorData);
                    case 429:
                        throw new PaymentGatewayRateLimitError(errorMessage, errorData);
                    default:
                        throw new PaymentGatewayUnknownError(errorMessage, errorData);
                }
            }

            return responseBody as T;
        } catch (error: any) {
            // If it's already a PaymentGatewayError, re-throw it
            if (error instanceof PaymentGatewayError) {
                throw error;
            }
            // For network errors or other unexpected issues before Asaas response
            console.error(`Network or unexpected error during Asaas request to ${endpoint}:`, error);
            throw new PaymentGatewayUnknownError(`Failed to connect to Asaas API for ${endpoint}.`, { originalMessage: error.message }, error);
        }
    }

    async get<T>(endpoint: string): Promise<T> {
        return this.request<T>(endpoint, { method: 'GET' });
    }

    async post<T>(endpoint: string, body: unknown): Promise<T> {
        return this.request<T>(endpoint, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    }

    async put<T>(endpoint: string, body: unknown): Promise<T> {
        return this.request<T>(endpoint, {
            method: 'PUT',
            body: JSON.stringify(body)
        });
    }

    async delete<T>(endpoint: string): Promise<T> {
        return this.request<T>(endpoint, { method: 'DELETE' });
    }
}

export default AsaasClient;
