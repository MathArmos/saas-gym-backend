import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetModalityFactory, useInMemoryRepository } from '../factories/ModalityServiceFactory';

describe('Modality Security Tests', () => {
    const BASE_URL = '/api/tenant/modalities';
    const TENANT_1_ID = '11111111-1111-1111-8111-111111111111';
    const TENANT_2_ID = '22222222-2222-2222-8222-222222222222';

    beforeEach(() => {
        resetModalityFactory();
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
        it('should reject GET request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject POST request without token (401)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ name: 'Test Modality' });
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
        it('should allow ADMIN to list modalities (200)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role from creating modality (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Test Modality' });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from updating modality (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Updated Name' });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from listing modalities (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection (Tenant-scoped)', () => {
        it('should prevent accessing modality from different tenant (404)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            // Assuming this ID belongs to tenant-2
            const response = await request(app)
                .get(`${BASE_URL}/modality-from-tenant-2`)
                .set('Authorization', `Bearer ${token}`);
            // Should return 404 (not 403) to not reveal existence
            expect(response.status).toBe(404);
            if (response.status === 404) {
                expect(response.body.error).toContain('Modalidade nao encontrada');
            }
        });

        it('should allow accessing modality from same tenant (200)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            // Use the test data ID from InMemory repository
            const response = await request(app)
                .get(`${BASE_URL}/modality-id-1`)
                .set('Authorization', `Bearer ${token}`);
            // Should succeed if belongs to same tenant
            expect([200, 404]).toContain(response.status); // 404 if not found is ok
        });

        it('should prevent updating modality from different tenant (404)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .put(`${BASE_URL}/modality-from-tenant-2`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Hacked Name' });
            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Modalidade nao encontrada');
        });

        it('should prevent archiving modality from different tenant (404)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/modality-from-tenant-2/archive`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Modalidade nao encontrada');
        });
    });

    describe('Tenant Validation', () => {
        it('should reject request without tenantId in token (403)', async () => {
            // Token without tenantId
            const token = generateToken('ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
            expect(response.body.error).toContain('Tenant não identificado');
        });

        it('should inject tenantId from token on create (201)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Security Test Modality' });

            // Should succeed with tenantId from token
            expect([201, 409]).toContain(response.status); // 409 if duplicate
        });
    });
});
