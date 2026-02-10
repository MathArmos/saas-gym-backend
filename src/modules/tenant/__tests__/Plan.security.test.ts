import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import { resetPlanFactory, useInMemoryRepository } from '../factories/PlanServiceFactory';
import { resetModalityFactory, useInMemoryRepository as useInMemoryModalityRepository } from '../factories/ModalityServiceFactory';

describe('Plan Security Tests', () => {
    const BASE_URL = '/api/tenant/plans';
    const TENANT_1_ID = '11111111-1111-1111-8111-111111111111';
    const TENANT_2_ID = '22222222-2222-2222-8222-222222222222';

    beforeEach(() => {
        resetPlanFactory();
        useInMemoryRepository();
        resetModalityFactory();
        useInMemoryModalityRepository();
    });

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const createTestModality = async (tenantId: string) => {
        const token = generateToken('ADMIN', tenantId);
        const response = await request(app)
            .post('/api/tenant/modalities')
            .set('Authorization', `Bearer ${token}`)
            .send({
                name: `Test Modality ${Date.now()}-${Math.random()}`
            });

        if (response.status !== 201) {
            throw new Error(`Failed to create test modality: ${response.status} - ${JSON.stringify(response.body)}`);
        }

        return response.body.id;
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
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role (403)', async () => {
            const modalityId = await createTestModality(TENANT_1_ID);
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });
            expect(response.status).toBe(403);
        });
    });

    describe('IDOR Protection', () => {
        it('should reject tenantId in body as unknown field (400)', async () => {
            const modalityId = await createTestModality(TENANT_1_ID);
            const token = generateToken('ADMIN', TENANT_1_ID);

            // Try to create plan with tenantId in body (should be rejected by allowedFields check)
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    tenantId: TENANT_2_ID, // Attempting to inject different tenant
                    name: 'Malicious Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            expect(response.status).toBe(400);
            expect(response.body.error).toContain('Campos desconhecidos nao sao permitidos');
        });

        it('should use authenticated user tenantId from JWT on create', async () => {
            const modalityId = await createTestModality(TENANT_1_ID);
            const token = generateToken('ADMIN', TENANT_1_ID);

            // Create plan without tenantId in body (comes from JWT)
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    name: 'Test Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(TENANT_1_ID);
        });

        it('should prevent cross-tenant plan access when listing', async () => {
            // Create plan in tenant-1
            const modalityId = await createTestModality(TENANT_1_ID);
            const token1 = generateToken('ADMIN', TENANT_1_ID);
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    name: 'Plan 1',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            // Try to access from tenant-2
            const token2 = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token2}`);

            expect(response.status).toBe(200);
            // Should not see tenant-1's plans
            expect(response.body).not.toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        name: 'Plan 1'
                    })
                ])
            );
        });

        it('should prevent cross-tenant plan access by ID (404)', async () => {
            // Create plan in tenant-1
            const modalityId = await createTestModality(TENANT_1_ID);
            const token1 = generateToken('ADMIN', TENANT_1_ID);
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    name: 'Plan 1',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            const planId = createResponse.body.id;

            // Try to access from tenant-2
            const token2 = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${planId}`)
                .set('Authorization', `Bearer ${token2}`);

            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Plano nao encontrado');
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

    describe('Update IDOR Protection', () => {
        it('should prevent cross-tenant plan update (404)', async () => {
            // Create plan in tenant-1
            const modalityId = await createTestModality(TENANT_1_ID);
            const token1 = generateToken('ADMIN', TENANT_1_ID);
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    name: 'Original Plan',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            const planId = createResponse.body.id;

            // Try to update from tenant-2
            const token2 = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .put(`${BASE_URL}/${planId}`)
                .set('Authorization', `Bearer ${token2}`)
                .send({
                    name: 'Updated Plan'
                });

            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Plano nao encontrado');
        });
    });

    describe('Archive IDOR Protection', () => {
        it('should prevent cross-tenant plan archival (404)', async () => {
            // Create plan in tenant-1
            const modalityId = await createTestModality(TENANT_1_ID);
            const token1 = generateToken('ADMIN', TENANT_1_ID);
            const createResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send({
                    name: 'Plan to Archive',
                    description: 'Test Description',
                    priceCents: 10000,
                    interval: 'MONTHLY',
                    trialDays: 7,
                    modalityId
                });

            const planId = createResponse.body.id;

            // Try to archive from tenant-2
            const token2 = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/${planId}/archive`)
                .set('Authorization', `Bearer ${token2}`);

            expect(response.status).toBe(404);
            expect(response.body.error).toContain('Plano nao encontrado');
        });
    });
});
