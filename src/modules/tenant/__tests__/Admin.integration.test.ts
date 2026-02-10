import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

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

    // Helper to generate JWT tokens
    const generateToken = (role: string = 'ADMIN', tenantId: string = TEST_TENANT_ID) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validAdmin = {
        email: 'admin@academia.com',
        password: 'SenhaForte123!', // Updated to meet strong password requirements
        name: 'Admin Academia',
        phone: '11999999999',
        cpf: '12345678909', // Valid CPF with correct checksum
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
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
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
            const token = generateToken();
            // First create an admin
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);

            // Try to create another with same email
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validAdmin, cpf: '52998224725' }); // Valid CPF

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when creating admin with duplicate CPF', async () => {
            const token = generateToken();
            // First create an admin
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);

            // Try to create another with same CPF
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validAdmin, email: 'outro@academia.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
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

        it('should return 400 when email is invalid', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validAdmin, email: 'invalid-email' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating admin without CPF', async () => {
            const token = generateToken();
            const adminWithoutCpf = { ...validAdmin };
            delete (adminWithoutCpf as any).cpf;

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(adminWithoutCpf);

            expect(response.status).toBe(201);
            expect(response.body.cpf).toBeNull();
        });

        it('should allow creating admin in different tenant with same email', async () => {
            const token1 = generateToken('ADMIN', TEST_TENANT_ID);
            const token2 = generateToken('ADMIN', OTHER_TENANT_ID);

            // First create an admin in TEST_TENANT_ID
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token1}`).send(validAdmin);

            // Create another admin with same email but different tenant (forced by token)
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send(validAdmin);

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/admins
    // =========================================================================
    describe('GET /api/tenant/admins', () => {
        beforeEach(async () => {
            const token = generateToken();
            // Create an admin for list tests
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);
        });

        it('should return list of active admins for tenant', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('email');
            expect(response.body[0]).not.toHaveProperty('password');
        });

        it('should return empty array when no admins exist for tenant', async () => {
            const token = generateToken('ADMIN', '770e8400-e29b-41d4-a716-446655440002');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 401 when token is not provided', async () => {
            const response = await request(app)
                .get(BASE_URL);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should not return admins from other tenants', async () => {
            const token1 = generateToken('ADMIN', TEST_TENANT_ID);
            const token2 = generateToken('ADMIN', OTHER_TENANT_ID);

            // Create admin in another tenant
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token2}`).send({
                ...validAdmin,
                email: 'other@academia.com'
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
    // GET /api/tenant/admins/:id
    // =========================================================================
    describe('GET /api/tenant/admins/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should return admin by ID', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdAdminId);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when admin not found', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when admin belongs to different tenant', async () => {
            const token = generateToken('ADMIN', OTHER_TENANT_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 when token is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/admins/:id
    // =========================================================================
    describe('PUT /api/tenant/admins/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should update admin with valid data', async () => {
            const token = generateToken();
            const updateData = {
                name: 'Admin Atualizado',
                phone: '11888888888'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.phone).toBe(updateData.phone);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when updating non-existent admin', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate email', async () => {
            const token = generateToken();
            // Create another admin
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({
                ...validAdmin,
                email: 'outro@academia.com',
                cpf: '52998224725' // Valid CPF
            });

            // Try to update first admin with second admin's email
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ email: 'outro@academia.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when updating to duplicate CPF', async () => {
            const token = generateToken();
            // Create another admin
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({
                ...validAdmin,
                email: 'outro@academia.com',
                cpf: '52998224725' // Valid CPF
            });

            // Try to update first admin with second admin's CPF
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ cpf: '52998224725' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
        });

        it('should allow updating password', async () => {
            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ password: 'NovaSenhaForte123!' }); // Strong password

            expect(response.status).toBe(200);
            expect(response.body).not.toHaveProperty('password');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/admins/:id/archive
    // =========================================================================
    describe('PATCH /api/tenant/admins/:id/archive', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send(validAdmin);
            createdAdminId = response.body.id;
        });

        it('should archive the admin', async () => {
            const token = generateToken();
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when archiving non-existent admin', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived admin', async () => {
            const token = generateToken();
            // First archive
            await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            // Try to archive again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivado');
        });

        it('should not return archived admin in list', async () => {
            const token = generateToken();
            // Archive the admin
            await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            // Get list
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            const archivedAdmin = response.body.find(
                (admin: { id: string }) => admin.id === createdAdminId
            );
            expect(archivedAdmin).toBeUndefined();
        });
    });
});
