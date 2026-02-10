import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetFactory, setUserRepository } from '../factories/UserServiceFactory';
import InMemoryUserRepository from '../repositories/in-memory/InMemoryUserRepository.js';

describe('User Validation Tests', () => {
    const BASE_URL = '/api/tenant/users';
    let userRepository: InMemoryUserRepository;

    beforeAll(() => {
        userRepository = new InMemoryUserRepository();
        setUserRepository(userRepository);
    });

    beforeEach(() => {
        userRepository.clear();
    });

    afterAll(() => {
        resetFactory();
    });

    const generateToken = (role: string = 'ADMIN', tenantId: string = 'tenant-1') => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId, userType: 'admin' },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Password Strength Validation', () => {
        const token = generateToken();

        it('should reject password with less than 12 characters (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'Short1!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('12 caracteres');
        });

        it('should reject password without uppercase letter (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'nouppercase123!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('maiuscula');
        });

        it('should reject password without lowercase letter (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'NOLOWERCASE123!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('minuscula');
        });

        it('should reject password without digit (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'NoDigitPassword!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('numero');
        });

        it('should reject password without special character (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'NoSpecialChar123',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('especial');
        });

        it('should reject password longer than 72 characters (400)', async () => {
            const longPassword = 'A'.repeat(60) + 'a1!' + 'B'.repeat(10); // 73+ chars
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: longPassword,
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('72 caracteres');
        });

        it('should accept strong password (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'StrongPassword123!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(201);
            expect(response.body.email).toBe('user@test.com');
        });

        it('should accept password with various special characters (201)', async () => {
            const specialChars = ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'];

            for (let i = 0; i < specialChars.length; i++) {
                const char = specialChars[i];
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        email: `user${i}@test.com`,
                        password: `TestPassword123${char}`,
                        name: 'Test User',
                        phone: '11999999999'
                    });
                expect(response.status).toBe(201);
            }
        });
    });

    describe('Email Validation and Normalization', () => {
        const token = generateToken();

        it('should reject invalid email format (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'invalid-email',
                    password: 'StrongPassword123!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Email');
        });

        it('should normalize email to lowercase (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'UPPERCASE@EXAMPLE.COM',
                    password: 'StrongPassword123!',
                    name: 'Test User Uppercase',
                    phone: '11999999998'
                });
            expect(response.status).toBe(201);
            expect(response.body.email).toBe('uppercase@example.com');
        });

        it('should trim whitespace from email (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: '  usertrim@test.com  ',
                    password: 'StrongPassword123!',
                    name: 'Test User Trim',
                    phone: '11999999997'
                });
            expect(response.status).toBe(201);
            expect(response.body.email).toBe('usertrim@test.com');
        });

        it('should prevent duplicate emails in same tenant (409)', async () => {
            // Create first user
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'duplicate@test.com',
                    password: 'StrongPassword123!',
                    name: 'First User',
                    phone: '11999999999'
                });

            // Try to create second user with same email
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'duplicate@test.com',
                    password: 'StrongPassword123!',
                    name: 'Second User',
                    phone: '11888888888'
                });
            expect(response.status).toBe(409);
        });

        it('should allow same email in different tenants (201)', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create user in tenant-1
            const response1 = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    email: 'shared@test.com',
                    password: 'StrongPassword123!',
                    name: 'User 1',
                    phone: '11999999999'
                });
            expect(response1.status).toBe(201);

            // Create user with same email in tenant-2
            const response2 = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send({
                    email: 'shared@test.com',
                    password: 'StrongPassword123!',
                    name: 'User 2',
                    phone: '11888888888'
                });
            expect(response2.status).toBe(201);
        });
    });

    describe('Required Fields Validation', () => {
        const token = generateToken();

        it('should reject missing email (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    password: 'StrongPassword123!',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Email');
        });

        it('should reject missing password (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    name: 'Test User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Senha');
        });

        it('should reject missing name (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'StrongPassword123!',
                    phone: '11999999999'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Nome');
        });

        it('should reject missing phone (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'StrongPassword123!',
                    name: 'Test User'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Telefone');
        });
    });

    describe('Update Validation', () => {
        const token = generateToken();
        let userId: string;

        beforeEach(async () => {
            // Create a user first
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'original@test.com',
                    password: 'StrongPassword123!',
                    name: 'Original User',
                    phone: '11999999999'
                });
            userId = createResponse.body.id;
        });

        it('should reject weak password on update (400)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${userId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    password: 'weak'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('12 caracteres');
        });

        it('should accept strong password on update (200)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${userId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    password: 'NewStrongPassword123!'
                });
            expect(response.status).toBe(200);
        });

        it('should normalize email on update (200)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${userId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: '  UPDATEDEMAIL@UNIQUE.COM  '
                });
            expect(response.status).toBe(200);
            expect(response.body.email).toBe('updatedemail@unique.com');
        });

        it('should reject unknown fields (400)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${userId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    unknownField: 'value'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('desconhecidos');
        });
    });

    describe('Role Validation', () => {
        const token = generateToken();

        it('should accept valid role (201)', async () => {
            const validRoles = ['ADMIN', 'MANAGER', 'TRAINER', 'RECEPTIONIST'];

            for (const role of validRoles) {
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({
                        email: `${role.toLowerCase()}@test.com`,
                        password: 'StrongPassword123!',
                        name: `${role} User`,
                        phone: '11999999999',
                        role: role
                    });
                expect(response.status).toBe(201);
                expect(response.body.role).toBe(role);
            }
        });

        it('should reject invalid role (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'StrongPassword123!',
                    name: 'Test User',
                    phone: '11999999999',
                    role: 'INVALID_ROLE'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Role');
        });
    });
});
