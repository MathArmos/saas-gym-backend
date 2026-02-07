import request from 'supertest';
import app from '../../../app.js';

// Factory imports
import {
    setModalityRepository,
    resetModalityFactory
} from '../factories/ModalityServiceFactory.js';

// Repository imports
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository.js';

describe('Modality (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/modalities';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000'; // UUID válido
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001'; // UUID para outro tenant
    let createdModalityId: string;

    // Shared repository instance
    let modalityRepository: InMemoryModalityRepository;

    const validModality = {
        tenantId: TEST_TENANT_ID,
        name: 'Musculação'
    };

    beforeAll(() => {
        // Create and inject in-memory repository
        modalityRepository = new InMemoryModalityRepository();
        setModalityRepository(modalityRepository);
    });

    beforeEach(() => {
        // Clear repository between tests
        modalityRepository.clear();
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetModalityFactory();
    });

    // =========================================================================
    // POST /api/tenant/modalities
    // =========================================================================
    describe('POST /api/tenant/modalities', () => {
        it('should create a new modality with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validModality);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe(validModality.name);
            expect(response.body.tenantId).toBe(TEST_TENANT_ID);
            expect(response.body.isActive).toBe(true);

            createdModalityId = response.body.id;
        });

        it('should return 409 when creating modality with duplicate name', async () => {
            // First create a modality
            await request(app).post(BASE_URL).send(validModality);

            // Try to create another with same name
            const response = await request(app)
                .post(BASE_URL)
                .send(validModality);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when name is too short', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validModality, name: 'A' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating modality in different tenant with same name', async () => {
            // First create a modality in TEST_TENANT_ID
            await request(app).post(BASE_URL).send(validModality);

            // Create another modality with same name but different tenant
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validModality, tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/modalities
    // =========================================================================
    describe('GET /api/tenant/modalities', () => {
        beforeEach(async () => {
            // Create a modality for list tests
            await request(app).post(BASE_URL).send(validModality);
        });

        it('should return list of active modalities for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('name');
        });

        it('should return empty array when no modalities exist for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: '770e8400-e29b-41d4-a716-446655440002' });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(BASE_URL);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('tenantId');
        });

        it('should not return modalities from other tenants', async () => {
            // Create modality in another tenant
            await request(app).post(BASE_URL).send({
                ...validModality,
                tenantId: OTHER_TENANT_ID,
                name: 'Crossfit'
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
    // GET /api/tenant/modalities/:id
    // =========================================================================
    describe('GET /api/tenant/modalities/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validModality);
            createdModalityId = response.body.id;
        });

        it('should return modality by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdModalityId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdModalityId);
            expect(response.body.name).toBe(validModality.name);
        });

        it('should return 404 when modality not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when modality belongs to different tenant', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdModalityId}`)
                .query({ tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdModalityId}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/modalities/:id
    // =========================================================================
    describe('PUT /api/tenant/modalities/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validModality);
            createdModalityId = response.body.id;
        });

        it('should update modality with valid data', async () => {
            const updateData = {
                name: 'Musculação Avançada'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdModalityId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
        });

        it('should return 404 when updating non-existent modality', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate name', async () => {
            // Create another modality
            await request(app).post(BASE_URL).send({
                ...validModality,
                name: 'Crossfit'
            });

            // Try to update first modality with second modality's name
            const response = await request(app)
                .put(`${BASE_URL}/${createdModalityId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'Crossfit' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('nome');
        });

        it('should allow updating with same name (no conflict with itself)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdModalityId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: validModality.name });

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(validModality.name);
        });
    });

    // =========================================================================
    // PATCH /api/tenant/modalities/:id/archive
    // =========================================================================
    describe('PATCH /api/tenant/modalities/:id/archive', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validModality);
            createdModalityId = response.body.id;
        });

        it('should archive the modality', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdModalityId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
        });

        it('should return 404 when archiving non-existent modality', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived modality', async () => {
            // First archive
            await request(app)
                .patch(`${BASE_URL}/${createdModalityId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            // Try to archive again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdModalityId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivada');
        });

        it('should not return archived modality in list', async () => {
            // Archive the modality
            await request(app)
                .patch(`${BASE_URL}/${createdModalityId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            // Get list
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            const archivedModality = response.body.find(
                (modality: { id: string }) => modality.id === createdModalityId
            );
            expect(archivedModality).toBeUndefined();
        });
    });
});
