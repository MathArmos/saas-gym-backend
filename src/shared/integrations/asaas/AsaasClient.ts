import { AsaasErrorResponse } from './types';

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

        const response = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                'access_token': this.apiKey,
                ...options.headers
            }
        });

        const data = await response.json();

        if (!response.ok) {
            const errorData = data as AsaasErrorResponse;
            const errorMessage = errorData.errors?.[0]?.description || 'Asaas API error';
            throw new Error(errorMessage);
        }

        return data as T;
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
