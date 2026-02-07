import request from 'supertest';
import app from '../../../app.js';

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

    const validModality = {
        tenantId: TEST_TENANT_ID,
        name: 'Musculação',
        description: 'Treino de musculação'
    };

    beforeAll(async () => {
        planRepository = new InMemoryPlanRepository();
        modalityRepository = new InMemoryModalityRepository();
        setPlanRepository(planRepository);
        setModalityRepository(modalityRepository);

        // Create modality for tests
        const modalityResponse = await request(app)
            .post('/api/tenant/modalities')
            .send(validModality);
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
        tenantId: TEST_TENANT_ID,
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
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPlan, modalityId });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe(validPlan.name);
            expect(response.body.priceCents).toBe(validPlan.priceCents);
            expect(response.body.interval).toBe(validPlan.interval);
            expect(response.body.trialDays).toBe(validPlan.trialDays);
            expect(response.body.isActive).toBe(true);
            expect(response.body.modalityId).toBe(modalityId);

            createdPlanId = response.body.id;
        });

        it('should return 409 when creating plan with duplicate name', async () => {
            await request(app).post(BASE_URL).send({ ...validPlan, modalityId });

            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPlan, modalityId });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should return 404 when modality does not exist', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPlan, modalityId: '00000000-0000-0000-0000-000000000000' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Modalidade');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ name: 'Test' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating plan without description', async () => {
            const planWithoutDesc = { ...validPlan, modalityId };
            delete (planWithoutDesc as any).description;

            const response = await request(app)
                .post(BASE_URL)
                .send(planWithoutDesc);

            expect(response.status).toBe(201);
            expect(response.body.description).toBeNull();
        });

        it('should allow creating plan in different tenant with same name', async () => {
            await request(app).post(BASE_URL).send({ ...validPlan, modalityId });

            // Create modality for other tenant
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .send({ ...validModality, tenantId: OTHER_TENANT_ID });

            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPlan, tenantId: OTHER_TENANT_ID, modalityId: otherModalityResponse.body.id });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/plans
    // =========================================================================
    describe('GET /api/tenant/plans', () => {
        beforeEach(async () => {
            await request(app).post(BASE_URL).send({ ...validPlan, modalityId });
        });

        it('should return list of active plans for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('name');
        });

        it('should return empty array when no plans exist for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: '770e8400-e29b-41d4-a716-446655440002' });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app).get(BASE_URL);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('tenantId');
        });

        it('should not return plans from other tenants', async () => {
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .send({ ...validModality, tenantId: OTHER_TENANT_ID });

            await request(app).post(BASE_URL).send({
                ...validPlan,
                tenantId: OTHER_TENANT_ID,
                name: 'Plano Outro Tenant',
                modalityId: otherModalityResponse.body.id
            });

            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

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
            const response = await request(app).post(BASE_URL).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should return plan by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdPlanId);
            expect(response.body.name).toBe(validPlan.name);
        });

        it('should return 404 when plan not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when plan belongs to different tenant', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`)
                .query({ tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/plans/:id
    // =========================================================================
    describe('PUT /api/tenant/plans/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should update plan with valid data', async () => {
            const updateData = {
                name: 'Plano Atualizado',
                priceCents: 20000
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.priceCents).toBe(updateData.priceCents);
        });

        it('should return 404 when updating non-existent plan', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate name', async () => {
            await request(app).post(BASE_URL).send({
                ...validPlan,
                name: 'Plano Anual',
                modalityId
            });

            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'Plano Anual' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should return 404 when updating to non-existent modality', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .query({ tenantId: TEST_TENANT_ID })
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
            const response = await request(app).post(BASE_URL).send({ ...validPlan, modalityId });
            createdPlanId = response.body.id;
        });

        it('should archive the plan', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
        });

        it('should return 404 when archiving non-existent plan', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived plan', async () => {
            await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivado');
        });

        it('should not return archived plan in list', async () => {
            await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            const archivedPlan = response.body.find(
                (plan: { id: string }) => plan.id === createdPlanId
            );
            expect(archivedPlan).toBeUndefined();
        });
    });
});
