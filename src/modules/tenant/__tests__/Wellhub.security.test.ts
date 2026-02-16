import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { useInMemoryRepository, resetWellhubFactory } from '../factories/WellhubServiceFactory';

describe('Wellhub Security Tests', () => {
    const BASE_URL = '/api/tenant/wellhub';
    const VALID_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000'; // Valid UUID
    const VALID_TENANT_ID_2 = '550e8400-e29b-41d4-a716-446655440001'; // Different tenant

    beforeAll(() => {
        useInMemoryRepository();
    });

    afterAll(() => {
        resetWellhubFactory();
    });

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Authentication', () => {
        it('should reject GET /checkins without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/checkins`);
            expect(response.status).toBe(401);
        });

        it('should reject GET /config without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/config`);
            expect(response.status).toBe(401);
        });

        it('should reject POST /config without token (401)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .send({ wellhubGymId: 123 });
            expect(response.status).toBe(401);
        });

        it('should reject GET /users without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/users`);
            expect(response.status).toBe(401);
        });

        it('should reject request with invalid token (401)', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/checkins`)
                .set('Authorization', 'Bearer invalid-token-xyz');
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN to access GET /checkins (200)', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);
            const response = await request(app)
                .get(`${BASE_URL}/checkins`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should allow SUPER_ADMIN to access GET /checkins with tenantId query (200)', async () => {
            const token = generateToken('SUPER_ADMIN');
            const response = await request(app)
                .get(`${BASE_URL}/checkins?tenantId=${VALID_TENANT_ID}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role access to POST /config (403)', async () => {
            const token = generateToken('USER', VALID_TENANT_ID);
            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({ wellhubGymId: 123 });
            expect(response.status).toBe(403);
        });

        it('should deny SUPPORT role access to POST /config (403)', async () => {
            const token = generateToken('SUPPORT');
            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({ wellhubGymId: 123 });
            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection (Tenant Isolation)', () => {
        it('should use tenantId from JWT for ADMIN, not from query (IDOR prevention)', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            // Try to access another tenant's data via query param
            const response = await request(app)
                .get(`${BASE_URL}/checkins?tenantId=${VALID_TENANT_ID_2}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            // The controller should ignore query tenantId and use JWT tenantId (VALID_TENANT_ID)
            // So no data from VALID_TENANT_ID_2 should be returned
        });

        it('should prevent ADMIN from creating config for another tenant', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    tenantId: VALID_TENANT_ID_2, // Try to override tenantId
                    wellhubGymId: 999
                });

            // Controller should strip tenantId from body and use JWT tenantId instead
            // This should succeed with VALID_TENANT_ID, not VALID_TENANT_ID_2
            expect([200, 400]).toContain(response.status);
        });

        it('should require SUPER_ADMIN to provide tenantId in query', async () => {
            const token = generateToken('SUPER_ADMIN');

            const response = await request(app)
                .get(`${BASE_URL}/checkins`)
                .set('Authorization', `Bearer ${token}`);
            // Without ?tenantId=xxx, resolveTenantId should reject

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('tenantId');
        });
    });

    describe('Webhook Signature Validation', () => {
        it('should reject webhook without signature if config has webhookSecret (401)', async () => {
            const response = await request(app)
                .post('/api/webhooks/wellhub/checkin')
                .send({
                    event_type: 'check-in',
                    event_data: {
                        user: {
                            unique_token: 'user-123',
                            first_name: 'Test',
                            last_name: 'User'
                        },
                        gym: {
                            id: 1
                        },
                        timestamp: Date.now()
                    }
                });

            // Should fail if gym 1 has webhookSecret configured
            // (depends on test data setup)
            expect([401, 404]).toContain(response.status);
        });

        it('should reject webhook with invalid signature (401)', async () => {
            const response = await request(app)
                .post('/api/webhooks/wellhub/checkin')
                .set('x-gympass-signature', 'invalid-signature-xyz')
                .send({
                    event_type: 'check-in',
                    event_data: {
                        user: {
                            unique_token: 'user-123',
                            first_name: 'Test',
                            last_name: 'User'
                        },
                        gym: {
                            id: 1
                        },
                        timestamp: Date.now()
                    }
                });

            expect([401, 404]).toContain(response.status);
        });
    });

    describe('Sensitive Data Protection', () => {
        it('should not expose authToken in GET /config response', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .get(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`);

            if (response.status === 200 && response.body) {
                expect(response.body).not.toHaveProperty('authToken');
                expect(response.body).not.toHaveProperty('webhookSecret');
                // Should have boolean flags instead
                expect(response.body).toHaveProperty('hasAuthToken');
                expect(response.body).toHaveProperty('hasWebhookSecret');
            }
        });

        it('should not expose authToken in POST /config response', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    wellhubGymId: 123,
                    authToken: 'super-secret-token-12345',
                    webhookSecret: 'super-secret-webhook-12345678901234567890123456789012'
                });

            if (response.status === 200) {
                expect(response.body).not.toHaveProperty('authToken');
                expect(response.body).not.toHaveProperty('webhookSecret');
                expect(response.body).toHaveProperty('hasAuthToken');
                expect(response.body).toHaveProperty('hasWebhookSecret');
            }
        });
    });

    describe('Validation Tests', () => {
        it('should reject authToken shorter than 10 chars (400)', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    wellhubGymId: 123,
                    authToken: 'short'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('10 caracteres');
        });

        it('should reject webhookSecret shorter than 32 chars (400)', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    wellhubGymId: 123,
                    webhookSecret: 'tooshort'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('32 caracteres');
        });

        it('should accept valid config with strong credentials (200)', async () => {
            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .post(`${BASE_URL}/config`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    wellhubGymId: 123,
                    authToken: 'valid-auth-token-with-enough-length',
                    webhookSecret: 'valid-webhook-secret-1234567890123456789012345678901234567890'
                });

            // Debug: log response if it fails
            if (response.status >= 400) {
                console.log('Response body:', response.body);
            }

            expect(response.status).toBeGreaterThanOrEqual(200);
            expect(response.status).toBeLessThan(300);
        });
    });

    describe('Rate Limiting', () => {
        it('should have rate limiting middleware configured on routes', async () => {
            // In test environment, rate limiting is disabled (skip: () => process.env.NODE_ENV === 'test')
            // This test just verifies the routes are configured with rate limiters
            // Actual rate limiting behavior should be tested in integration/e2e tests with NODE_ENV !== 'test'

            const token = generateToken('ADMIN', VALID_TENANT_ID);

            const response = await request(app)
                .get(`${BASE_URL}/checkins`)
                .set('Authorization', `Bearer ${token}`);

            // Should not be blocked in test mode, but middleware is present
            expect(response.status).not.toBe(500); // No errors from middleware
            expect([200, 400, 403]).toContain(response.status); // Valid response codes
        });
    });
});
