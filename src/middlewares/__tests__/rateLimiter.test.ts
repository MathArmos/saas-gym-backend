import request from 'supertest';
import app from '../../app';
import jwt from 'jsonwebtoken';

describe('Rate Limiter Tests', () => {
    const BASE_URL = '/api/saas/admin';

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

    beforeEach(() => {
        // Enable rate limiting for these tests
        process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
        // Restore original NODE_ENV
        process.env.NODE_ENV = originalEnv;
    });

    describe('Admin Creation Rate Limiter', () => {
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
                    .post(BASE_URL)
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
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        ...validAdmin,
                        email: `blocked${Date.now()}-${i}@example.com`
                    });
            }

            // 6th request should be rate limited
            const response = await request(app)
                .post(BASE_URL)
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
                    .post(BASE_URL)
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
                .post(BASE_URL)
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

    describe('Admin Read Rate Limiter', () => {
        it('should allow up to 100 read requests within 15 minutes', async () => {
            // Test with fewer requests to keep test fast (e.g., 10 requests)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);

                expect(response.status).toBe(200);
            }
        });

        // Note: Testing 101 requests would be slow, so we verify the limiter exists
        it('should have read rate limiter configured', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('100');
        });
    });

    describe('Admin Mutation Rate Limiter', () => {
        it('should allow up to 20 mutation requests within 15 minutes', async () => {
            // Test with fewer requests (e.g., 5 update attempts)
            for (let i = 0; i < 5; i++) {
                const response = await request(app)
                    .put(`${BASE_URL}/non-existent-id-${i}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ name: 'Updated Name' });

                // Will get 404 (not found) or 400 (validation), but not 429 (rate limit)
                expect(response.status).not.toBe(429);
            }
        });

        it('should have mutation rate limiter configured', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Test' });

            // Check for rate limit headers
            expect(response.headers).toHaveProperty('ratelimit-limit');
            expect(response.headers['ratelimit-limit']).toBe('20');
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
                    .post(BASE_URL)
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
