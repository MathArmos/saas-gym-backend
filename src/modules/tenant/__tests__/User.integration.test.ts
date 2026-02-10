import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Factory imports
import {
    setUserRepository,
    resetUserFactory
} from '../factories/UserServiceFactory.js';

// Repository imports
import InMemoryUserRepository from '../repositories/in-memory/InMemoryUserRepository.js';

describe('User (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/users';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000'; // UUID válido
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001'; // UUID para outro tenant
    let createdUserId: string;

    // Shared repository instance
    let userRepository: InMemoryUserRepository;

    const generateToken = (tenantId: string = TEST_TENANT_ID) => {
        return jwt.sign(
            { sub: 'admin-id', email: 'admin@test.com', role: 'ADMIN', tenantId, userType: 'admin' },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validUser = {
        email: 'user@academia.com',
        password: 'StrongPassword123!',
        name: 'User Academia',
        phone: '11999999999',
        cpf: '12345678901',
        role: 'RECEPTIONIST'
    };

    beforeAll(() => {
        // Create and inject in-memory repository
        userRepository = new InMemoryUserRepository();
        setUserRepository(userRepository);
    });

    beforeEach(() => {
        // Clear repository between tests
        userRepository.clear();
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetUserFactory();
    });

    // =========================================================================
    // POST /api/tenant/users
    // =========================================================================
    describe('POST /api/tenant/users', () => {
        it('should create a new user with valid data', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.email).toBe(validUser.email);
            expect(response.body.name).toBe(validUser.name);
            expect(response.body.tenantId).toBe(TEST_TENANT_ID);
            expect(response.body.role).toBe(validUser.role);
            expect(response.body.isActive).toBe(true);
            expect(response.body).not.toHaveProperty('password');

            createdUserId = response.body.id;
        });

        it('should return 409 when creating user with duplicate email', async () => {
            const token = generateToken();
            // First create a user
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);

            // Try to create another with same email
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validUser, cpf: '98765432100' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when creating user with duplicate CPF', async () => {
            const token = generateToken();
            // First create a user
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);

            // Try to create another with same CPF
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validUser, email: 'outro@academia.com' });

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
                .send({ ...validUser, email: 'invalid-email' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating user without CPF', async () => {
            const token = generateToken();
            const userWithoutCpf = { ...validUser };
            delete (userWithoutCpf as any).cpf;

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(userWithoutCpf);

            expect(response.status).toBe(201);
            expect(response.body.cpf).toBeNull();
        });

        it('should allow creating user in different tenant with same email', async () => {
            // First create a user in TEST_TENANT_ID
            const token1 = generateToken(TEST_TENANT_ID);
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token1}`)
                .send(validUser);

            // Create another user with same email but different tenant
            const token2 = generateToken(OTHER_TENANT_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send(validUser);

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/users
    // =========================================================================
    describe('GET /api/tenant/users', () => {
        beforeEach(async () => {
            // Create a user for list tests
            const token = generateToken();
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);
        });

        it('should return list of active users for tenant', async () => {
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

        it('should return empty array when no users exist for tenant', async () => {
            const token = generateToken('770e8400-e29b-41d4-a716-446655440002');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should not return users from other tenants', async () => {
            // Create user in another tenant
            const token2 = generateToken(OTHER_TENANT_ID);
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token2}`)
                .send({
                    ...validUser,
                    email: 'other@academia.com'
                });

            const token1 = generateToken(TEST_TENANT_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token1}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].tenantId).toBe(TEST_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/users/:id
    // =========================================================================
    describe('GET /api/tenant/users/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);
            createdUserId = response.body.id;
        });

        it('should return user by ID', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdUserId);
            expect(response.body.email).toBe(validUser.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when user not found', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when user belongs to different tenant', async () => {
            const token = generateToken(OTHER_TENANT_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/users/:id
    // =========================================================================
    describe('PUT /api/tenant/users/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);
            createdUserId = response.body.id;
        });

        it('should update user with valid data', async () => {
            const token = generateToken();
            const updateData = {
                name: 'User Atualizado',
                phone: '11888888888'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.phone).toBe(updateData.phone);
            expect(response.body.email).toBe(validUser.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when updating non-existent user', async () => {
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
            // Create another user
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validUser,
                    email: 'outro@academia.com',
                    cpf: '98765432100'
                });

            // Try to update first user with second user's email
            const response = await request(app)
                .put(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ email: 'outro@academia.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when updating to duplicate CPF', async () => {
            const token = generateToken();
            // Create another user
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validUser,
                    email: 'outro@academia.com',
                    cpf: '98765432100'
                });

            // Try to update first user with second user's CPF
            const response = await request(app)
                .put(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ cpf: '98765432100' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
        });

        it('should allow updating password', async () => {
            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${createdUserId}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ password: 'NewStrongPassword123!' });

            expect(response.status).toBe(200);
            expect(response.body).not.toHaveProperty('password');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/users/:id/archive
    // =========================================================================
    describe('PATCH /api/tenant/users/:id/archive', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validUser);
            createdUserId = response.body.id;
        });

        it('should archive the user', async () => {
            const token = generateToken();
            const response = await request(app)
                .patch(`${BASE_URL}/${createdUserId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when archiving non-existent user', async () => {
            const token = generateToken();
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when archiving already archived user', async () => {
            const token = generateToken();
            // First archive
            await request(app)
                .patch(`${BASE_URL}/${createdUserId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            // Try to archive again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdUserId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('arquivado');
        });

        it('should not return archived user in list', async () => {
            const token = generateToken();
            // Archive the user
            await request(app)
                .patch(`${BASE_URL}/${createdUserId}/archive`)
                .set('Authorization', `Bearer ${token}`);

            // Get list
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            const archivedUser = response.body.find(
                (user: { id: string }) => user.id === createdUserId
            );
            expect(archivedUser).toBeUndefined();
        });
    });
});
