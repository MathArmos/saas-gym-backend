import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetAdminFactory, useInMemoryRepository } from '../factories/AdminServiceFactory';

describe('Admin Security Tests', () => {
    const BASE_URL = '/api/tenant/admins';

    beforeEach(() => {
        resetAdminFactory();
        useInMemoryRepository();
    });

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    describe('Authentication', () => {
        it('should reject request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN role to access (200)', async () => {
            const token = generateToken('ADMIN', 'tenant-1');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role (403)', async () => {
            const token = generateToken('USER', 'tenant-1');
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'newadmin@test.com',
                    password: 'StrongPassword123!',
                    name: 'New Admin',
                    phone: '11999999999'
                });
            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection', () => {
        it('should prevent cross-tenant admin creation by forcing authenticated user tenantId', async () => {
            const token = generateToken('ADMIN', 'tenant-1');

            // Try to create admin (will be created with authenticated user's tenantId)
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'malicious@test.com',
                    password: 'StrongPassword123!',
                    name: 'Malicious Admin',
                    phone: '11999999999'
                });

            expect(response.status).toBe(201);

            // Verify it was created with the authenticated user's tenantId (tenant-1)
            // The admin should exist in tenant-1, not tenant-2
            const verifyToken = generateToken('ADMIN', 'tenant-1');
            const verifyResponse = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${verifyToken}`);

            expect(verifyResponse.status).toBe(200);
            expect(verifyResponse.body).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        email: 'malicious@test.com'
                    })
                ])
            );
        });

        it('should prevent cross-tenant admin access when listing', async () => {
            // Create admin in tenant-1
            const token1 = generateToken('ADMIN', 'tenant-1');
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    email: 'admin1@test.com',
                    password: 'StrongPassword123!',
                    name: 'Admin 1',
                    phone: '11999999999'
                });

            // Try to access from tenant-2
            const token2 = generateToken('ADMIN', 'tenant-2');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token2}`);

            expect(response.status).toBe(200);
            // Should not see tenant-1's admins
            expect(response.body).not.toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        email: 'admin1@test.com'
                    })
                ])
            );
        });

        it('should require tenantId in authenticated user token', async () => {
            const tokenWithoutTenant = generateToken('ADMIN'); // No tenantId
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${tokenWithoutTenant}`);

            expect(response.status).toBe(403);
            expect(response.body.error).toContain('Tenant nao identificado');
        });
    });

    describe('Password Exclusion', () => {
        it('should never return password in response', async () => {
            const token = generateToken('ADMIN', 'tenant-1');

            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    email: 'secure@test.com',
                    password: 'StrongPassword123!',
                    name: 'Secure Admin',
                    phone: '11999999999'
                });

            expect(createResponse.status).toBe(201);
            expect(createResponse.body).not.toHaveProperty('password');

            // Verify in list endpoint too
            const listResponse = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(listResponse.status).toBe(200);
            listResponse.body.forEach((admin: any) => {
                expect(admin).not.toHaveProperty('password');
            });
        });
    });
});
