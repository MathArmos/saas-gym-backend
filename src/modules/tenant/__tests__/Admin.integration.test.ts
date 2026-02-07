import request from 'supertest';
import app from '../../../app.js';

// Factory imports
import {
    setAdminRepository,
    resetAdminFactory
} from '../factories/AdminServiceFactory.js';

// Repository imports
import InMemoryAdminRepository from '../repositories/in-memory/InMemoryAdminRepository.js';

describe('Admin (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/admins';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000'; // UUID válido
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001'; // UUID para outro tenant
    let createdAdminId: string;

    // Shared repository instance
    let adminRepository: InMemoryAdminRepository;

    const validAdmin = {
        tenantId: TEST_TENANT_ID,
        email: 'admin@academia.com',
        password: 'senha123',
        name: 'Admin Academia',
        phone: '11999999999',
        cpf: '12345678901',
        role: 'ADMIN'
    };

    beforeAll(() => {
        // Create and inject in-memory repository
        adminRepository = new InMemoryAdminRepository();
        setAdminRepository(adminRepository);
    });

    beforeEach(() => {
        // Clear repository between tests
        adminRepository.clear();
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetAdminFactory();
    });

    // =========================================================================
    // POST /api/tenant/admins
    // =========================================================================
    describe('POST /api/tenant/admins', () => {
        it('should create a new admin with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validAdmin);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body.name).toBe(validAdmin.name);
            expect(response.body.tenantId).toBe(TEST_TENANT_ID);
            expect(response.body.role).toBe(validAdmin.role);
            expect(response.body.isActive).toBe(true);
            expect(response.body).not.toHaveProperty('password');

            createdAdminId = response.body.id;
        });

        it('should return 409 when creating admin with duplicate email', async () => {
            // First create an admin
            await request(app).post(BASE_URL).send(validAdmin);

            // Try to create another with same email
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validAdmin, cpf: '98765432100' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when creating admin with duplicate CPF', async () => {
            // First create an admin
            await request(app).post(BASE_URL).send(validAdmin);

            // Try to create another with same CPF
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validAdmin, email: 'outro@academia.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ name: 'Test' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when email is invalid', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validAdmin, email: 'invalid-email' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating admin without CPF', async () => {
            const adminWithoutCpf = { ...validAdmin };
            delete (adminWithoutCpf as any).cpf;

            const response = await request(app)
                .post(BASE_URL)
                .send(adminWithoutCpf);

            expect(response.status).toBe(201);
            expect(response.body.cpf).toBeNull();
        });

        it('should allow creating admin in different tenant with same email', async () => {
            // First create an admin in TEST_TENANT_ID
            await request(app).post(BASE_URL).send(validAdmin);

            // Create another admin with same email but different tenant
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validAdmin, tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/admins
    // =========================================================================
    describe('GET /api/tenant/admins', () => {
        beforeEach(async () => {
            // Create an admin for list tests
            await request(app).post(BASE_URL).send(validAdmin);
        });

        it('should return list of active admins for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('email');
            expect(response.body[0]).not.toHaveProperty('password');
        });

        it('should return empty array when no admins exist for tenant', async () => {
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

        it('should not return admins from other tenants', async () => {
            // Create admin in another tenant
            await request(app).post(BASE_URL).send({
                ...validAdmin,
                tenantId: OTHER_TENANT_ID,
                email: 'other@academia.com'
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
    // GET /api/tenant/admins/:id
    // =========================================================================
    describe('GET /api/tenant/admins/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should return admin by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdAdminId);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when admin not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when admin belongs to different tenant', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/admins/:id
    // =========================================================================
    describe('PUT /api/tenant/admins/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should update admin with valid data', async () => {
            const updateData = {
                name: 'Admin Atualizado',
                phone: '11888888888'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.phone).toBe(updateData.phone);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when updating non-existent admin', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate email', async () => {
            // Create another admin
            await request(app).post(BASE_URL).send({
                ...validAdmin,
                email: 'outro@academia.com',
                cpf: '98765432100'
            });

            // Try to update first admin with second admin's email
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ email: 'outro@academia.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when updating to duplicate CPF', async () => {
            // Create another admin
            await request(app).post(BASE_URL).send({
                ...validAdmin,
                email: 'outro@academia.com',
                cpf: '98765432100'
            });

            // Try to update first admin with second admin's CPF
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ cpf: '98765432100' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
        });

        it('should allow updating password', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ password: 'novasenha123' });

            expect(response.status).toBe(200);
            expect(response.body).not.toHaveProperty('password');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/admins/:id/archive
    // =========================================================================
    describe('PATCH /api/tenant/admins/:id/archive', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should archive the admin', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when archiving non-existent admin', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived admin', async () => {
            // First archive
            await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            // Try to archive again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivado');
        });

        it('should not return archived admin in list', async () => {
            // Archive the admin
            await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .query({ tenantId: TEST_TENANT_ID });

            // Get list
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            const archivedAdmin = response.body.find(
                (admin: { id: string }) => admin.id === createdAdminId
            );
            expect(archivedAdmin).toBeUndefined();
        });
    });
});
