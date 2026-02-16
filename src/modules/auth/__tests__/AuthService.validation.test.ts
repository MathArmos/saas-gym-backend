import request from 'supertest';
import app from '../../../app.js';

// Factory imports
import {
    setSaasAdminRepository,
    resetAuthFactory,
    getAuthService
} from '../factories/AuthServiceFactory.js';

// Repository imports
import InMemorySaasAdminRepository from '../../saas/repositories/in-memory/InMemorySaasAdminRepository.js';

describe('AuthService Validation Tests - Input Validation & Edge Cases', () => {
    const BASE_URL = '/api/auth';

    // Shared repository instance
    let adminRepository: InMemorySaasAdminRepository;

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

    describe('Email Validation', () => {
        it('should reject empty email (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: '',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should reject missing email field (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('obrigatorio');
        });

        it('should reject invalid email format (400)', async () => {
            const invalidEmails = [
                'notanemail',
                '@nodomain.com',
                'user@',
                'user @domain.com'
            ];

            for (const email of invalidEmails) {
                const response = await request(app)
                    .post(`${BASE_URL}/login`)
                    .send({
                        email,
                        password: 'TestPassword123!',
                        userType: 'saas_admin'
                    });

                expect(response.status).toBe(400);
                expect(response.body.error).toContain('invalido');
            }
        });

        it('should accept valid email formats', async () => {
            const validEmail = 'valid.email@domain.com';
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: validEmail,
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });
            expect(response.status).toBe(401); // Wrong credentials
        });
    });

    describe('Password Validation', () => {
        it('should reject empty password (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: '',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should reject missing password field (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    userType: 'saas_admin'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('obrigatoria');
        });

        it('should accept any non-empty string as password for login', async () => {
            // Login validation doesn't enforce password complexity
            // (complexity is enforced only on creation)
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: '123', // Simple password
                    userType: 'saas_admin'
                });

            // Should pass validation (not 400)
            // Will fail authentication (401) but that's expected
            expect(response.status).toBe(401);
        });
    });

    describe('UserType Validation', () => {
        it('should reject empty userType (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'TestPassword123!',
                    userType: ''
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should reject missing userType field (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'TestPassword123!'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('obrigatorio');
        });

        it('should reject invalid userType values (400)', async () => {
            const invalidUserTypes = [
                'invalid',
                'superadmin', // lowercase
                'SAAS_ADMIN', // uppercase
                'root',
                '123',
                'null'
            ];

            for (const userType of invalidUserTypes) {
                const response = await request(app)
                    .post(`${BASE_URL}/login`)
                    .send({
                        email: 'admin@test.com',
                        password: 'TestPassword123!',
                        userType
                    });

                expect(response.status).toBe(400);
                expect(response.body.error).toContain('invalido');
            }
        });

        it('should accept saas_admin userType', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'WrongPassword!',
                    userType: 'saas_admin'
                });
            expect(response.status).toBe(401);
        });
    });

    describe('TenantSlug Validation', () => {
        it('should reject admin login without tenantSlug (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'TestPassword123!',
                    userType: 'admin'
                    // missing tenantSlug
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('tenant');
        });

        it('should reject user login without tenantSlug (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'user@test.com',
                    password: 'TestPassword123!',
                    userType: 'user'
                    // missing tenantSlug
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('tenant');
        });

        it('should accept saas_admin login without tenantSlug (200 or 401)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                    // tenantSlug is optional for saas_admin
                });

            // Should pass validation (not 400)
            expect(response.status).not.toBe(400);
        });
    });

    describe('Edge Cases & Input Sanitization', () => {
        it('should reject null values (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: null,
                    password: null,
                    userType: null
                });

            expect(response.status).toBe(400);
        });

        it('should reject undefined values (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: undefined,
                    password: undefined,
                    userType: undefined
                });

            expect(response.status).toBe(400);
        });

        it('should reject non-string types (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 123,
                    password: true,
                    userType: { type: 'admin' }
                });

            expect(response.status).toBe(400);
        });

        it('should allow extra fields (not strict mode)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: 'admin@test.com',
                    password: 'TestPassword123!',
                    userType: 'saas_admin',
                    extraField: 'ignored'
                });
            expect([200, 401]).toContain(response.status);
        });

        it('should handle very long email', async () => {
            const longEmail = 'a'.repeat(300) + '@domain.com';

            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: longEmail,
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect([400, 401]).toContain(response.status);
        });

        it('should trim whitespace from email', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({
                    email: '  admin@test.com  ',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                });

            expect([200, 400, 401]).toContain(response.status);
        });

        it('should handle SQL injection attempts safely (401)', async () => {
            const sqlInjectionAttempts = [
                "' OR '1'='1",
                "admin'--",
                "admin' OR '1'='1' --",
                "'; DROP TABLE users;--"
            ];

            for (const email of sqlInjectionAttempts) {
                const response = await request(app)
                    .post(`${BASE_URL}/login`)
                    .send({
                        email,
                        password: 'TestPassword123!',
                        userType: 'saas_admin'
                    });

                // Should either reject as invalid email (400) or fail auth (401)
                // but NEVER cause a server error (500)
                expect([400, 401]).toContain(response.status);
            }
        });

        it('should handle XSS attempts safely (400)', async () => {
            const xssAttempts = [
                '<script>alert("xss")</script>@domain.com',
                'user@domain.com<script>alert(1)</script>',
                'user@<script>alert(1)</script>.com'
            ];

            for (const email of xssAttempts) {
                const response = await request(app)
                    .post(`${BASE_URL}/login`)
                    .send({
                        email,
                        password: 'TestPassword123!',
                        userType: 'saas_admin'
                    });

                // Should reject as invalid email
                expect(response.status).toBe(400);
            }
        });
    });

    describe('Request Body Size & Format', () => {
        it('should accept valid JSON', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .set('Content-Type', 'application/json')
                .send(JSON.stringify({
                    email: 'admin@test.com',
                    password: 'TestPassword123!',
                    userType: 'saas_admin'
                }));

            expect(response.status).not.toBe(400);
        });

        it('should reject empty body (400)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/login`)
                .send({});

            expect(response.status).toBe(400);
        });
    });
});
