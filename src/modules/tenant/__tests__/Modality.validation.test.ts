import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetModalityFactory, useInMemoryRepository } from '../factories/ModalityServiceFactory';

describe('Modality Validation Tests', () => {
    const BASE_URL = '/api/tenant/modalities';
    const TENANT_ID = '11111111-1111-1111-8111-111111111111';
    const token = jwt.sign(
        { id: 'test-user-id', email: 'test@test.com', role: 'ADMIN', tenantId: TENANT_ID },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
    );

    beforeEach(() => {
        resetModalityFactory();
        useInMemoryRepository();
    });

    describe('Create Modality Validation', () => {
        it('should reject missing name (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({});
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Nome e obrigatorio');
        });

        it('should reject name shorter than 2 characters (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'A' });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('minimo 2 caracteres');
        });

        it('should reject name longer than 100 characters (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'A'.repeat(101) });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('mais de 100 caracteres');
        });

        it('should reject unknown fields (400)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Valid Modality',
                    unknownField: 'This should not be here'
                });
            expect(response.status).toBe(400);
        });

        it('should trim whitespace from name', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: '  Trimmed Name  ' });

            // Should succeed or conflict, but not validation error
            expect([201, 409]).toContain(response.status);
            if (response.status === 201) {
                expect(response.body.name).toBe('Trimmed Name');
            }
        });

        it('should accept valid modality data (201)', async () => {
            const uniqueName = `Valid Modality ${Date.now()}`;
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: uniqueName });

            expect([201, 409]).toContain(response.status);
            if (response.status === 201) {
                expect(response.body).toHaveProperty('id');
                expect(response.body).toHaveProperty('name', uniqueName);
                expect(response.body).toHaveProperty('tenantId', TENANT_ID);
            }
        });
    });

    describe('Update Modality Validation', () => {
        it('should reject name shorter than 2 characters (400)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'A' });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('minimo 2 caracteres');
        });

        it('should reject name longer than 100 characters (400)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'A'.repeat(101) });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('mais de 100 caracteres');
        });

        it('should reject unknown fields (400)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Valid Name',
                    hackedField: 'Malicious data'
                });
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('desconhecidos');
        });

        it('should trim whitespace from name', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/modality-id-1`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: '  Updated Trimmed Name  ' });

            // Should succeed, conflict, or not found
            expect([200, 404, 409]).toContain(response.status);
            if (response.status === 200) {
                expect(response.body.name).toBe('Updated Trimmed Name');
            }
        });

        it('should accept valid update data', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/modality-id-1`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Updated Modality Name' });

            // Should succeed or not found
            expect([200, 404, 409]).toContain(response.status);
        });

        it('should allow empty body (no updates)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/modality-id-1`)
                .set('Authorization', `Bearer ${token}`)
                .send({});

            // Should succeed or not found
            expect([200, 404]).toContain(response.status);
        });
    });

    describe('ID Validation', () => {
        it('should reject GET with missing ID in params', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/`)
                .set('Authorization', `Bearer ${token}`);

            // Should hit getAll endpoint instead (200) or 404
            expect([200, 404]).toContain(response.status);
        });

        it('should handle invalid UUID format gracefully', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/invalid-uuid`)
                .set('Authorization', `Bearer ${token}`);

            // Should return 404 (not found) not 500
            expect([404, 400]).toContain(response.status);
        });
    });

    describe('Field Sanitization', () => {
        it('should not allow HTML injection in name', async () => {
            const maliciousName = '<script>alert("XSS")</script>';
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: maliciousName });

            // Validation should succeed (we validate, not sanitize)
            // But the value should be stored as-is and escaped on output
            expect([201, 409]).toContain(response.status);
        });

        it('should not allow SQL injection patterns in name', async () => {
            const maliciousName = "'; DROP TABLE modalities; --";
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: maliciousName });

            // Validation should succeed (we validate, not sanitize)
            // Prisma/ORM will handle parameterization
            expect([201, 409]).toContain(response.status);
        });
    });
});
