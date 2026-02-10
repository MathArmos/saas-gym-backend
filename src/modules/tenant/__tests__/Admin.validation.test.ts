import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetAdminFactory, useInMemoryRepository } from '../factories/AdminServiceFactory';

describe('Admin Validation Tests', () => {
    const BASE_URL = '/api/tenant/admins';

    beforeEach(() => {
        resetAdminFactory();
        useInMemoryRepository();
    });

    const generateToken = (role: string = 'ADMIN', tenantId: string = 'tenant-1') => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Password Strength', () => {
        const token = generateToken();

        it('should reject password shorter than 12 characters (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'Short1!', // Only 7 chars
                    name: 'Test Admin',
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
                    email: 'test@example.com',
                    password: 'weakpassword123!', // No uppercase
                    name: 'Test Admin',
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
                    email: 'test@example.com',
                    password: 'WEAKPASSWORD123!', // No lowercase
                    name: 'Test Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('minuscula');
        });

        it('should reject password without number (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: 'WeakPassword!', // No number
                    name: 'Test Admin',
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
                    email: 'test@example.com',
                    password: 'WeakPassword123', // No special char
                    name: 'Test Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('caractere especial');
        });

        it('should reject password longer than 72 characters (400)', async () => {
            const longPassword = 'A'.repeat(73) + 'a1!'; // 76 chars total
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'test@example.com',
                    password: longPassword,
                    name: 'Test Admin',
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
                    email: 'strong@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
        });
    });

    describe('Email Normalization', () => {
        const token = generateToken();

        it('should normalize email to lowercase', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'UPPERCASE@EXAMPLE.COM',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(201);
            expect(response.body.email).toBe('uppercase@example.com');
        });

        it('should trim whitespace from email', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: '  trimmed@example.com  ',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(201);
            expect(response.body.email).toBe('trimmed@example.com');
        });

        it('should prevent duplicate emails with different cases', async () => {
            const token = generateToken();

            // Create first admin
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'duplicate@example.com',
                    password: 'StrongPassword123!',
                    name: 'First Admin',
                    phone: '11999999999'
                });

            // Try to create with different case
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'DUPLICATE@EXAMPLE.COM',
                    password: 'StrongPassword123!',
                    name: 'Second Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(409);
            expect(response.body.error).toContain('Email ja esta em uso');
        });
    });

    describe('CPF Validation', () => {
        const token = generateToken();

        it('should reject CPF with wrong length (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'cpf@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999',
                    cpf: '123456789' // Only 9 digits
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('11 digitos');
        });

        it('should reject CPF with all same digits (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'cpf@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999',
                    cpf: '00000000000' // All zeros
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('CPF invalido');
        });

        it('should reject CPF with invalid checksum (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'cpf@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999',
                    cpf: '12345678901' // Invalid checksum
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('CPF invalido');
        });

        it('should accept valid CPF (201)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'validcpf@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999',
                    cpf: '12345678909' // Valid CPF
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
        });

        it('should accept admin without CPF (optional field)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'nocpf@example.com',
                    password: 'StrongPassword123!',
                    name: 'Test Admin',
                    phone: '11999999999'
                    // No CPF field
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
        });
    });
});
