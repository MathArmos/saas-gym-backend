import request from 'supertest';
import app from '../../app';
import jwt from 'jsonwebtoken';
import { useInMemoryRepository as useSaasAdminInMemory } from '../../modules/saas/factories/SaasAdminServiceFactory';

describe('Rate Limiter Tests', () => {
    const SAAS_ADMIN_URL = '/api/saas/admin';
    const LOGIN_URL = '/api/auth/login';
    const DASHBOARD_URL = '/api/tenant/dashboard/summary';

    // Generate auth token for tests
    const generateToken = (role: string = 'SUPER_ADMIN') => {
        return jwt.sign(
            { id: 'test-admin-id', email: 'admin@test.com', role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const token = generateToken();

    // Store original NODE_ENV
    const originalEnv = process.env.NODE_ENV;

    beforeAll(() => {
        // Use in-memory repositories for tests
        useSaasAdminInMemory();
    });

    beforeEach(() => {
        // Enable rate limiting for these tests
        process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
    });

    describe('Creation Rate Limiter (5 req/15min)', () => {
        it('should allow up to 5 creation requests within 15 minutes', async () => {
            const validAdmin = {
                email: `test${Date.now()}@example.com`,
                password: 'SecurePass123!',
                name: 'Test Admin',
                role: 'SUPPORT'
            };

            // Make 5 requests (should all succeed)
            for (let i = 0; i < 5; i++) {
                const response = await request(app)
                    .post(SAAS_ADMIN_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        ...validAdmin,
                        email: `test${Date.now()}-${i}@example.com`
                    });

                // First 5 should succeed (201 or 409 if duplicate)
                expect([201, 409]).toContain(response.status);
            }
        });

        it('should block the 6th creation request with 429 status', async () => {
            const validAdmin = {
                email: `blocked${Date.now()}@example.com`,
                password: 'SecurePass123!',
                name: 'Blocked Admin',
                role: 'SUPPORT'
            };

            // Make 5 successful requests first
            for (let i = 0; i < 5; i++) {
                await request(app)
                    .post(SAAS_ADMIN_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        ...validAdmin,
                        email: `blocked${Date.now()}-${i}@example.com`
                    });
            }

            // 6th request should be rate limited
            const response = await request(app)
                .post(SAAS_ADMIN_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validAdmin,
                    email: `blocked${Date.now()}-final@example.com`
                });

            expect(response.status).toBe(429);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Muitas tentativas');
        });

        it('should include retry-after information in rate limit response', async () => {
            // Make 5 requests to hit the limit
            for (let i = 0; i < 5; i++) {
                await request(app)
                    .post(SAAS_ADMIN_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        email: `retry${Date.now()}-${i}@example.com`,
                        password: 'SecurePass123!',
                        name: 'Retry Test',
                        role: 'SUPPORT'
                    });
            }

            // Next request should be blocked
            const response = await request(app)
                .post(SAAS_ADMIN_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: `retry${Date.now()}-final@example.com`,
                    password: 'SecurePass123!',
                    name: 'Retry Test',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(429);
            expect(response.body).toHaveProperty('retryAfter');
            expect(typeof response.body.retryAfter).toBe('number');
        });
    });

    describe('Read Rate Limiter (100 req/15min)', () => {
        it('should allow up to 100 read requests within 15 minutes', async () => {
            // Test with fewer requests to keep test fast (e.g., 10 requests)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .get(SAAS_ADMIN_URL)
                    .set('Authorization', `Bearer ${token}`);

                expect(response.status).toBe(200);
            }
        });

        // Note: Testing 101 requests would be slow, so we verify the limiter exists
        it('should have read rate limiter configured with limit of 100', async () => {
            const response = await request(app)
                .get(SAAS_ADMIN_URL)
                .set('Authorization', `Bearer ${token}`);

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('100');
        });
    });

    describe('Mutation Rate Limiter (20 req/15min)', () => {
        it('should allow up to 20 mutation requests within 15 minutes', async () => {
            // Test with fewer requests (e.g., 5 update attempts)
            for (let i = 0; i < 5; i++) {
                const response = await request(app)
                    .put(`${SAAS_ADMIN_URL}/non-existent-id-${i}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ name: 'Updated Name' });

                // Will get 404 (not found) or 400 (validation), but not 429 (rate limit)
                expect(response.status).not.toBe(429);
            }
        });

        it('should have mutation rate limiter configured with limit of 20', async () => {
            const response = await request(app)
                .put(`${SAAS_ADMIN_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Test' });

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('20');
        });
    });

    describe('Login Rate Limiter (5 req/15min) - CRITICAL', () => {
        it('should have login rate limiter configured with limit of 5', async () => {
            const response = await request(app)
                .post(LOGIN_URL)
                .send({
                    email: 'test@example.com',
                    password: 'wrongpassword'
                });

            // Check for rate limit headers (login will fail with 401, but headers should be present)
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('5');
        });

        it('should block the 6th login attempt with 429 status', async () => {
            // Make 5 login attempts
            for (let i = 0; i < 5; i++) {
                await request(app)
                    .post(LOGIN_URL)
                    .send({
                        email: `bruteforce${Date.now()}-${i}@example.com`,
                        password: 'wrongpassword'
                    });
            }

            // 6th attempt should be rate limited
            const response = await request(app)
                .post(LOGIN_URL)
                .send({
                    email: 'bruteforce@example.com',
                    password: 'wrongpassword'
                });

            expect(response.status).toBe(429);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Muitas tentativas');
        });
    });

    describe('Dashboard Rate Limiter (100 req/15min)', () => {
        it('should have dashboard rate limiter configured with limit of 100', async () => {
            const response = await request(app)
                .get(DASHBOARD_URL)
                .set('Authorization', `Bearer ${token}`);

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('100');
        });

        it('should allow multiple dashboard requests within limit', async () => {
            // Make 10 dashboard requests (should all succeed)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .get(DASHBOARD_URL)
                    .set('Authorization', `Bearer ${token}`);

                expect(response.status).not.toBe(429);
            }
        });
    });

    describe('Rate Limiter Disabled in Test Environment', () => {
        beforeEach(() => {
            // Restore test environment
            process.env.NODE_ENV = 'test';
        });

        it('should skip rate limiting when NODE_ENV is test', async () => {
            // Make 10 rapid requests (should all succeed without rate limiting)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .post(SAAS_ADMIN_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        email: `skip${Date.now()}-${i}@example.com`,
                        password: 'SecurePass123!',
                        name: 'Skip Test',
                        role: 'SUPPORT'
                    });

                // Should succeed (201) or duplicate (409), never rate limited (429)
                expect(response.status).not.toBe(429);
            }
        });
    });
});
