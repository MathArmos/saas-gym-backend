import request from 'supertest';
import app from '../../app';

describe('Webhook Rate Limiter Tests', () => {
    const SAAS_WEBHOOK_URL = '/api/saas/webhooks/asaas';
    const PAYMENT_WEBHOOK_URL = '/api/webhooks/payments';

    // Store original NODE_ENV
    const originalEnv = process.env.NODE_ENV;
    const originalToken = process.env.ASAAS_WEBHOOK_TOKEN;

    beforeAll(() => {
        // Set webhook token for tests
        process.env.ASAAS_WEBHOOK_TOKEN = 'test-webhook-token';
    });

    beforeEach(() => {
        // Enable rate limiting for these tests
        process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
    });

    afterAll(() => {
        // Restore original token
        process.env.ASAAS_WEBHOOK_TOKEN = originalToken;
    });

    describe('Webhook Rate Limiter (50 req/minute)', () => {
        it('should allow up to 50 webhook requests within 1 minute', async () => {
            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    subscription: 'sub_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            // Make 5 requests (testing subset of 50 to keep test fast)
            for (let i = 0; i < 5; i++) {
                const response = await request(app)
                    .post(SAAS_WEBHOOK_URL)
                    .set('asaas-access-token', 'test-webhook-token')
                    .send(validPayload);

                // Should not be rate limited
                expect(response.status).not.toBe(429);
            }
        });

        it('should block the 51st webhook request with 429 status', async () => {
            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            // Make 50 requests (this will be slow but necessary for rate limit testing)
            for (let i = 0; i < 50; i++) {
                await request(app)
                    .post(PAYMENT_WEBHOOK_URL)
                    .set('asaas-access-token', 'test-webhook-token')
                    .send(validPayload);
            }

            // 51st request should be rate limited
            const response = await request(app)
                .post(PAYMENT_WEBHOOK_URL)
                .set('asaas-access-token', 'test-webhook-token')
                .send(validPayload);

            expect(response.status).toBe(429);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Too many webhook requests');
        });

        it('should include retryAfter information in rate limit response', async () => {
            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            // Make 50 requests to hit the limit
            for (let i = 0; i < 50; i++) {
                await request(app)
                    .post(SAAS_WEBHOOK_URL)
                    .set('asaas-access-token', 'test-webhook-token')
                    .send(validPayload);
            }

            // Next request should be blocked with retry info
            const response = await request(app)
                .post(SAAS_WEBHOOK_URL)
                .set('asaas-access-token', 'test-webhook-token')
                .send(validPayload);

            expect(response.status).toBe(429);
            expect(response.body).toHaveProperty('retryAfter');
            expect(typeof response.body.retryAfter).toBe('number');
        });

        it('should have rate limiter configured with limit of 50', async () => {
            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            const response = await request(app)
                .post(SAAS_WEBHOOK_URL)
                .set('asaas-access-token', 'test-webhook-token')
                .send(validPayload);

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('50');
        });
    });

    describe('Rate Limiter Disabled in Test Environment', () => {
        beforeEach(() => {
            // Restore test environment
            process.env.NODE_ENV = 'test';
        });

        it('should skip rate limiting when NODE_ENV is test', async () => {
            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            // Make 10 rapid requests (should all succeed without rate limiting)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .post(SAAS_WEBHOOK_URL)
                    .set('asaas-access-token', 'test-webhook-token')
                    .send(validPayload);

                // Should never be rate limited in test environment
                expect(response.status).not.toBe(429);
            }
        });
    });

    describe('Rate Limiter Works with Auth Middleware', () => {
        it('should apply rate limiting before authentication', async () => {
            // Enable rate limiting
            process.env.NODE_ENV = 'production';

            const validPayload = {
                event: 'PAYMENT_RECEIVED',
                payment: {
                    id: 'pay_test',
                    customer: 'cus_test',
                    value: 100,
                    status: 'RECEIVED'
                }
            };

            // Make 50 requests WITHOUT token (should still be rate limited)
            for (let i = 0; i < 50; i++) {
                await request(app)
                    .post(PAYMENT_WEBHOOK_URL)
                    .send(validPayload);
            }

            // 51st request should be rate limited (429), not auth error (401)
            const response = await request(app)
                .post(PAYMENT_WEBHOOK_URL)
                .send(validPayload);

            expect(response.status).toBe(429);
        });
    });
});
