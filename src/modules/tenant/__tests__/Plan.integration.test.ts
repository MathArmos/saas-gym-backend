import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

import {
    setPlanRepository,
    resetPlanFactory
} from '../factories/PlanServiceFactory.js';

import {
    setModalityRepository,
    resetModalityFactory
} from '../factories/ModalityServiceFactory.js';

import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository.js';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository.js';

describe('Plan (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/plans';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001';
    let createdPlanId: string;
    let modalityId: string;

    let planRepository: InMemoryPlanRepository;
    let modalityRepository: InMemoryModalityRepository;

    // Helper to generate JWT tokens
    const generateToken = (role: string = 'ADMIN', tenantId: string = TEST_TENANT_ID) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    beforeAll(async () => {
        planRepository = new InMemoryPlanRepository();
        modalityRepository = new InMemoryModalityRepository();
        setPlanRepository(planRepository);
        setModalityRepository(modalityRepository);

        // Create modality for tests (using JWT auth)
        const token = generateToken();
        const modalityResponse = await request(app)
            .post('/api/tenant/modalities')
            .set('Authorization', `Bearer ${token}`)
            .send({ name: 'Musculação' });
        modalityId = modalityResponse.body.id;
    });

    beforeEach(() => {
        planRepository.clear();
    });

    afterAll(() => {
        resetPlanFactory();
        resetModalityFactory();
    });

    const validPlan = {
        name: 'Plano Mensal',
        description: 'Acesso completo mensal',
        priceCents: 15000,
        interval: 'MONTHLY',
        trialDays: 7
    };

    // =========================================================================
    // POST /api/tenant/plans
    // =========================================================================
    describe('POST /api/tenant/plans', () => {
        it('should create a new plan with valid data', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validPlan, modalityId });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe(validPlan.name);
            expect(response.body.tenantId).toBe(TEST_TENANT_ID);
            expect(response.body.priceCents).toBe(validPlan.priceCents);
            expect(response.body.interval).toBe(validPlan.interval);
            expect(response.body.trialDays).toBe(validPlan.trialDays);
            expect(response.body.isActive).toBe(true);
            expect(response.body.modalityId).toBe(modalityId);

            createdPlanId = response.body.id;
        });

        it('should return 409 when creating plan with duplicate name', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validPlan, modalityId });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validPlan, modalityId });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should return 404 when modality does not exist', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validPlan, modalityId: '00000000-0000-0000-0000-000000000000' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Modalidade');
        });

        it('should return 400 when required fields are missing', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Test' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating plan without description', async () => {
            const token = generateToken();
            const planWithoutDesc = { ...validPlan, modalityId };
            delete (planWithoutDesc as any).description;

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(planWithoutDesc);

            expect(response.status).toBe(201);
            expect(response.body.description).toBeNull();
        });

        it('should allow creating plan in different tenant with same name', async () => {
            const token1 = generateToken('ADMIN', TEST_TENANT_ID);
            const token2 = generateToken('ADMIN', OTHER_TENANT_ID);

            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token1}`).send({ ...validPlan, modalityId });

            // Create modality for other tenant
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .set('Authorization', `Bearer ${token2}`)
                .send({ name: 'Musculação' });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send({ ...validPlan, modalityId: otherModalityResponse.body.id });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/plans
    // =========================================================================
    describe('GET /api/tenant/plans', () => {
        beforeEach(async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validPlan, modalityId });
        });

        it('should return list of active plans for tenant', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('name');
        });

        it('should return empty array when no plans exist for tenant', async () => {
            const token = generateToken('ADMIN', '770e8400-e29b-41d4-a716-446655440002');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 401 when token is not provided', async () => {
            const response = await request(app).get(BASE_URL);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should not return plans from other tenants', async () => {
            const token1 = generateToken('ADMIN', TEST_TENANT_ID);
            const token2 = generateToken('ADMIN', OTHER_TENANT_ID);

            // Create modality for other tenant
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .set('Authorization', `Bearer ${token2}`)
                .send({ name: 'Crossfit' });

            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token2}`).send({
                ...validPlan,
                name: 'Plano Outro Tenant',
                modalityId: otherModalityResponse.body.id
            });

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].tenantId).toBe(TEST_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/plans/:id
    // =========================================================================
    describe('GET /api/tenant/plans/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should return plan by ID', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdPlanId);
            expect(response.body.name).toBe(validPlan.name);
        });

        it('should return 404 when plan not found', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when plan belongs to different tenant', async () => {
            const token = generateToken('ADMIN', OTHER_TENANT_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 when token is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/plans/:id
    // =========================================================================
    describe('PUT /api/tenant/plans/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should update plan with valid data', async () => {
            const token = generateToken();
            const updateData = {
                name: 'Plano Atualizado',
                priceCents: 20000
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${token}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.priceCents).toBe(updateData.priceCents);
        });

        it('should return 404 when updating non-existent plan', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate name', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({
                ...validPlan,
                name: 'Plano Anual',
                modalityId
            });

            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'Plano Anual' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should return 404 when updating to non-existent modality', async () => {
            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ modalityId: '00000000-0000-0000-0000-000000000000' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Modalidade');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/plans/:id/archive
    // =========================================================================
    describe('PATCH /api/tenant/plans/:id/archive', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should archive the plan', async () => {
            const token = generateToken();
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
        });

        it('should return 404 when archiving non-existent plan', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived plan', async () => {
            const token = generateToken();
            await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivado');
        });

        it('should not return archived plan in list', async () => {
            const token = generateToken();
            await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            const archivedPlan = response.body.find(
                (plan: { id: string }) => plan.id === createdPlanId
            );
            expect(archivedPlan).toBeUndefined();
        });
    });
});
