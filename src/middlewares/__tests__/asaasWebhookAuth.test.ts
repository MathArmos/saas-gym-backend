import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { asaasWebhookAuth } from '../asaasWebhookAuth';

describe('Asaas Webhook Authentication Middleware', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: NextFunction;
    const originalEnv = process.env.ASAAS_WEBHOOK_TOKEN;

    beforeEach(() => {
        // Setup mock request and response
        mockRequest = {
            headers: {},
            ip: '127.0.0.1'
        };

        mockResponse = {
            status: jest.fn<Response['status']>().mockReturnThis(),
            json: jest.fn<Response['json']>().mockReturnThis()
        };

        mockNext = jest.fn();

        // Set test token
        process.env.ASAAS_WEBHOOK_TOKEN = 'test-webhook-token';
    });

    afterEach(() => {
        // Restore original env
        process.env.ASAAS_WEBHOOK_TOKEN = originalEnv;
        jest.clearAllMocks();
    });

    describe('Security - Token Validation', () => {
        it('should reject webhook without token (401)', () => {
            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Missing asaas-access-token header'
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject webhook with invalid token (401)', () => {
            mockRequest.headers = { 'asaas-access-token': 'invalid-token' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Invalid webhook token'
            });
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should accept webhook with valid token', () => {
            mockRequest.headers = { 'asaas-access-token': 'test-webhook-token' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockNext).toHaveBeenCalled();
            expect(mockResponse.status).not.toHaveBeenCalled();
            expect(mockResponse.json).not.toHaveBeenCalled();
        });

        it('should return 500 if ASAAS_WEBHOOK_TOKEN is not configured', () => {
            delete process.env.ASAAS_WEBHOOK_TOKEN;

            mockRequest.headers = { 'asaas-access-token': 'some-token' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(500);
            expect(mockResponse.json).toHaveBeenCalledWith({
                error: 'Webhook authentication not configured'
            });
            expect(mockNext).not.toHaveBeenCalled();
        });
    });

    describe('Security - Attack Prevention', () => {
        it('should reject empty string token', () => {
            mockRequest.headers = { 'asaas-access-token': '' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should be case-sensitive on token validation', () => {
            mockRequest.headers = { 'asaas-access-token': 'TEST-WEBHOOK-TOKEN' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });

        it('should reject token with extra whitespace', () => {
            mockRequest.headers = { 'asaas-access-token': ' test-webhook-token ' };

            asaasWebhookAuth(mockRequest as Request, mockResponse as Response, mockNext);

            expect(mockResponse.status).toHaveBeenCalledWith(401);
            expect(mockNext).not.toHaveBeenCalled();
        });
    });
});
