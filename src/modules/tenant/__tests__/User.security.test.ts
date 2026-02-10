import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetFactory } from '../factories/UserServiceFactory';

describe('User Security Tests', () => {
    const BASE_URL = '/api/tenant/users';

    beforeEach(() => {
        resetFactory();
    });

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId, userType: 'admin' },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Authentication', () => {
        it('should reject request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
            expect(response.body.error).toBeDefined();
        });

        it('should reject invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
            expect(response.body.error).toBeDefined();
        });

        it('should reject expired token (401)', async () => {
            const expiredToken = jwt.sign(
                { sub: 'test-id', email: 'test@test.com', role: 'ADMIN', tenantId: 'tenant-1', userType: 'admin' },
                process.env.JWT_SECRET || 'test-secret',
                { expiresIn: '-1h' } // Already expired
            );

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${expiredToken}`);
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN role to create user (201)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'newuser@test.com',
                    password: 'StrongPassword123!',
                    name: 'New User',
                    phone: '11999999999',
                    role: 'MANAGER'
                });
            expect(response.status).toBe(201);
            expect(response.body.email).toBe('newuser@test.com');
        });

        it('should allow ADMIN role to read users (200)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
        });

        it('should deny non-ADMIN role (403)', async () => {
            const token = generateToken('MANAGER', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'newuser@test.com',
                    password: 'StrongPassword123!',
                    name: 'New User',
                    phone: '11999999999'
                });
            expect(response.status).toBe(403);
            expect(response.body.error).toBeDefined();
        });
    });

    describe('IDOR Protection (Tenant Isolation)', () => {
        it('should reject request without tenantId in JWT (403)', async () => {
            // JWT without tenantId
            const token = generateToken('ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
            expect(response.body.error).toContain('Tenant nao identificado');
        });

        it('should force tenantId from JWT on create (IDOR protection)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'hacker@test.com',
                    password: 'StrongPassword123!',
                    name: 'Hacker',
                    phone: '11999999999'
                });

            // Should succeed and use tenantId from JWT (tenant-1)
            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe('tenant-1');
        });

        it('should only return users from own tenant (200)', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create user in tenant-1
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    email: 'user1@test.com',
                    password: 'StrongPassword123!',
                    name: 'User 1',
                    phone: '11999999999'
                });

            // Create user in tenant-2
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send({
                    email: 'user2@test.com',
                    password: 'StrongPassword123!',
                    name: 'User 2',
                    phone: '11999999999'
                });

            // Tenant-1 should only see their user
            const response1 = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token1}`);
            expect(response1.status).toBe(200);
            expect(response1.body.length).toBe(1);
            expect(response1.body[0].email).toBe('user1@test.com');

            // Tenant-2 should only see their user
            const response2 = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token2}`);
            expect(response2.status).toBe(200);
            expect(response2.body.length).toBe(1);
            expect(response2.body[0].email).toBe('user2@test.com');
        });

        it('should prevent cross-tenant user access (404)', async () => {
            const token1 = generateToken('ADMIN', 'tenant-1');
            const token2 = generateToken('ADMIN', 'tenant-2');

            // Create user in tenant-1
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    email: 'user1@test.com',
                    password: 'StrongPassword123!',
                    name: 'User 1',
                    phone: '11999999999'
                });
            const userId = createResponse.body.id;

            // Tenant-2 tries to access tenant-1's user
            const response = await request(app)
                .get(`${BASE_URL}/${userId}`)
                .set('Authorization', `Bearer ${token2}`);
            expect(response.status).toBe(404);
        });
    });

    describe('Sensitive Data Protection', () => {
        it('should not return password in response', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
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
            expect(response.body.password).toBeUndefined();
        });

        it('should not return password in getById response', async () => {
            const token = generateToken('ADMIN', 'tenant-1');

            // Create user
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'user@test.com',
                    password: 'StrongPassword123!',
                    name: 'Test User',
                    phone: '11999999999'
                });

            // Get user
            const response = await request(app)
                .get(`${BASE_URL}/${createResponse.body.id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
            expect(response.body.password).toBeUndefined();
        });
    });
});
