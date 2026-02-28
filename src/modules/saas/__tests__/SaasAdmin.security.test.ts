import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Factory imports
import {
    setSaasAdminRepository,
    resetSaasAdminFactory
} from '../factories/SaasAdminServiceFactory.js';

// Repository imports
import InMemorySaasAdminRepository from '../repositories/in-memory/InMemorySaasAdminRepository.js';

describe('SaasAdmin Security Tests - Authentication & Authorization', () => {
    const BASE_URL = '/api/saas/admin';

    // Shared repository instance
    let adminRepository: InMemorySaasAdminRepository;

    // ID from the admin pre-seeded in InMemorySaasAdminRepository constructor
    const SEEDED_SUPER_ADMIN_ID = '1eb50f7b-7b8f-401e-bdf3-e833bd40ed7c';

    // Mock tokens
    const generateToken = (role: string, id: string = 'test-user-id') => {
        return jwt.sign(
            { sub: id, email: 'test@example.com', role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const superAdminToken = generateToken('SUPER_ADMIN', SEEDED_SUPER_ADMIN_ID);
    const supportToken = generateToken('SUPPORT', 'support-id');
    const unauthorizedToken = generateToken('DEVELOPER', 'dev-id');

    beforeAll(() => {
        // Create and inject in-memory repository
        // The constructor already seeds a SUPER_ADMIN with SEEDED_SUPER_ADMIN_ID
        adminRepository = new InMemorySaasAdminRepository();
        setSaasAdminRepository(adminRepository);
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetSaasAdminFactory();
    });

    describe('Authentication Tests', () => {
        it('should reject request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject request with invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');

            expect(response.status).toBe(401);
        });
    });

    describe('Authorization Tests - RBAC', () => {
        it('should allow SUPER_ADMIN to create admin (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    email: 'newadmin@test.com',
                    password: 'SecurePass123!',
                    name: 'New Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(201);
        });

        it('should deny SUPPORT from creating admin (403)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${supportToken}`)
                .send({
                    email: 'another@test.com',
                    password: 'SecurePass123!',
                    name: 'Another Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(403);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow SUPPORT to list admins (200)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${supportToken}`);

            expect(response.status).toBe(200);
        });

        it('should deny DEVELOPER from accessing admins (403)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${unauthorizedToken}`);

            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection Tests', () => {
        it('should prevent role escalation in updates (403)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/some-admin-id`)
                .set('Authorization', `Bearer ${supportToken}`)
                .send({ role: 'SUPER_ADMIN' });

            expect(response.status).toBe(403);
        });

        it('should prevent self-archival (403)', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${SEEDED_SUPER_ADMIN_ID}/archive`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(403);
            expect(response.body.error).toContain('própria conta');
        });
    });
});
