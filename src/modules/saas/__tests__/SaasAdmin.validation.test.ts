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

describe('SaasAdmin Validation Tests - Password Policy & Rate Limiting', () => {
    const BASE_URL = '/api/saas/admin';

    // Shared repository instance
    let adminRepository: InMemorySaasAdminRepository;

    const generateToken = (role: string = 'SUPER_ADMIN') => {
        return jwt.sign(
            { id: 'test-id', email: 'test@test.com', role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const token = generateToken();

    beforeAll(() => {
        // Create and inject in-memory repository
        adminRepository = new InMemorySaasAdminRepository();
        setSaasAdminRepository(adminRepository);
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetSaasAdminFactory();
    });

    describe('Password Strength Tests', () => {
        it('should reject password with less than 12 characters (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'Short1!', // Only 7 chars
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('12 caracteres');
        });

        it('should reject password without uppercase letter (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'nouppercase123!', // No uppercase
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('maiúscula');
        });

        it('should reject password without lowercase letter (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'NOLOWERCASE123!', // No lowercase
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('minúscula');
        });

        it('should reject password without number (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'NoNumberHere!', // No number
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('número');
        });

        it('should reject password without special character (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'NoSpecialChar123', // No special char
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('especial');
        });

        it('should accept strong password (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'strong@example.com',
                    password: 'StrongPassword123!', // Valid
                    name: 'Test Admin',
                    role: 'SUPPORT'
                });

            expect(response.status).toBe(201);
        });
    });

    // Note: Email normalization (.lowercase()) is enforced at schema level
    // Note: Rate limiting tests are skipped in test environment - manual testing required
});
