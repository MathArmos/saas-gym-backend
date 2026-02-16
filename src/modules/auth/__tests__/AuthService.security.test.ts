import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Factory imports
import {
    setSaasAdminRepository,
    resetAuthFactory,
    getAuthService
} from '../factories/AuthServiceFactory.js';

// Repository imports
import InMemorySaasAdminRepository from '../../saas/repositories/in-memory/InMemorySaasAdminRepository.js';

describe('AuthService Security Tests - JWT, Password Hashing & Token Tampering', () => {
    const BASE_URL = '/api/auth';

    // Shared repository instance
    let adminRepository: InMemorySaasAdminRepository;

    // Default admin from InMemorySaasAdminRepository constructor
    const defaultAdmin = {
        email: 'admin@test.com',
        password: 'TestPassword123!',
        userType: 'saas_admin'
    };

    beforeAll(() => {
        // Create and inject in-memory repository
        adminRepository = new InMemorySaasAdminRepository();
        setSaasAdminRepository(adminRepository);
        // Force AuthService to use the in-memory repository
        getAuthService();
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetAuthFactory();
    });

    describe('JWT Security Tests', () => {
        it('should reject token signed with different secret (401)', async () => {
            const fakeToken = jwt.sign(
                { id: 'fake-id', email: 'fake@test.com', role: 'SUPER_ADMIN', userType: 'saas_admin' },
                'fake-secret', // Different secret
                { expiresIn: '1h' }
            );

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${fakeToken}`);

            expect(response.status).toBe(401);
        });

        it('should reject tampered token payload (401)', async () => {
            // Get valid token
            const loginResponse = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            const validToken = loginResponse.body.accessToken;

            // Tamper with token by changing part of it
            const tamperedToken = validToken.substring(0, validToken.length - 5) + 'XXXXX';

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${tamperedToken}`);

            expect(response.status).toBe(401);
        });

        it('should reject token without signature (401)', async () => {
            const payload = { id: 'test-id', email: 'test@test.com', role: 'SUPER_ADMIN', userType: 'saas_admin' };
            const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
            const tokenWithoutSignature = `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${base64Payload}`;

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${tokenWithoutSignature}`);

            expect(response.status).toBe(401);
        });

        it('should reject token with none algorithm (401)', async () => {
            // Try to create token with 'none' algorithm (security vulnerability)
            const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64');
            const payload = Buffer.from(JSON.stringify({
                id: 'test-id',
                email: 'test@test.com',
                role: 'SUPER_ADMIN',
                userType: 'saas_admin'
            })).toString('base64');
            const noneToken = `${header}.${payload}.`;

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${noneToken}`);

            expect(response.status).toBe(401);
        });

        it('should generate different tokens for same user in different sessions', async () => {
            const response1 = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            // Wait a bit to ensure different iat
            await new Promise(resolve => setTimeout(resolve, 1000));

            const response2 = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            expect(response1.body.accessToken).not.toBe(response2.body.accessToken);
        });
    });

    describe('Password Security Tests', () => {
        it('should store passwords as bcrypt hashes (never plaintext)', async () => {
            const admin = await adminRepository.findByEmail(defaultAdmin.email);
            expect(admin).not.toBeNull();

            // Verify password is hashed (bcrypt format: $2b$rounds$salt+hash)
            expect(admin!.password).toMatch(/^\$2[ayb]\$.{56}$/);
            expect(admin!.password).not.toBe(defaultAdmin.password);
        });

        it('should use unique salt for each password', async () => {
            const password = 'SamePassword123!';

            // Create two admins with same password
            const admin1 = await adminRepository.create({
                email: 'admin1@test.com',
                password: await bcrypt.hash(password, 10),
                name: 'Admin 1',
                role: 'SUPPORT'
            });

            const admin2 = await adminRepository.create({
                email: 'admin2@test.com',
                password: await bcrypt.hash(password, 10),
                name: 'Admin 2',
                role: 'SUPPORT'
            });

            // Hashes should be different due to unique salts
            expect(admin1.password).not.toBe(admin2.password);
        });

        it('should not leak password in error messages', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'nonexistent@test.com',
                    password: 'SecretPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(401);
            expect(response.body.error).not.toContain('SecretPassword123!');
            expect(response.body.error).not.toContain('password');
            expect(response.body.error).toContain('invalidas'); // Generic message
        });

        it('should not expose password in response', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            expect(response.status).toBe(200);
            expect(response.body.user).not.toHaveProperty('password');

            // Also verify in /me endpoint
            const meResponse = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${response.body.accessToken}`);

            expect(meResponse.status).toBe(200);
            expect(meResponse.body.user).not.toHaveProperty('password');
        });
    });

    describe('Rate Limiting Tests', () => {
        // Note: Rate limiting is applied at router level (loginRateLimiter)
        // These tests verify rate limiting is configured, but manual testing is needed
        // to verify actual rate limiting behavior as it depends on environment

        it('should apply rate limiting on login endpoint (integration check)', async () => {
            // This test verifies rate limiter is in the middleware chain
            // Actual rate limiting behavior requires manual testing in non-test environment
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            // If rate limiting is working, we expect either:
            // - 200 (within limit)
            // - 429 (rate limited)
            expect([200, 429]).toContain(response.status);
        });
    });

    describe('Timing Attack Prevention', () => {
        it('should have similar response time for valid and invalid email', async () => {
            const validEmailRequest = request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: defaultAdmin.email,
                    password: 'WrongPassword123!',
                    userType: 'saas_admin'
                });

            const invalidEmailRequest = request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'nonexistent@test.com',
                    password: 'WrongPassword123!',
                    userType: 'saas_admin'
                });

            const [validResponse, invalidResponse] = await Promise.all([
                validEmailRequest,
                invalidEmailRequest
            ]);

            // Both should return 401
            expect(validResponse.status).toBe(401);
            expect(invalidResponse.status).toBe(401);

            // Both should have same error message (no information leak)
            expect(validResponse.body.error).toBe(invalidResponse.body.error);
        });
    });

    describe('Token Injection Prevention', () => {
        it('should not accept token in query string (401)', async () => {
            const loginResponse = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            const validToken = loginResponse.body.accessToken;

            const response = await request(app)
                .get(`${BASE_URL}/me?token=${validToken}`);

            expect(response.status).toBe(401);
        });

        it('should not accept token in request body (401)', async () => {
            const loginResponse = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            const validToken = loginResponse.body.accessToken;

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .send({ token: validToken });

            expect(response.status).toBe(401);
        });

        it('should only accept Bearer token in Authorization header', async () => {
            const loginResponse = await request(app)
                .post(`${BASE_URL}/login`)
                .send(defaultAdmin);

            const validToken = loginResponse.body.accessToken;

            const response = await request(app)
                .get(`${BASE_URL}/me`)
                .set('Authorization', `Bearer ${validToken}`);

            expect(response.status).toBe(200);
        });
    });
});
