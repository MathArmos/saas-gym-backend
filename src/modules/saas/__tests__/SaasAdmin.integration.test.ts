import request from 'supertest';
import app from '../../../app.js';

describe('SaasAdmin Integration Tests', () => {
    const BASE_URL = '/api/saas/admin';
    let createdAdminId: string;

    const validAdmin = {
        email: 'newadmin@test.com',
        password: '123456',
        name: 'Admin Test',
        role: 'SUPER_ADMIN'
    };

    describe('POST /api/saas/admin', () => {
        it('should create a new admin with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validAdmin);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body.name).toBe(validAdmin.name);
            expect(response.body.role).toBe(validAdmin.role);
            expect(response.body.isActive).toBe(true);
            expect(response.body).not.toHaveProperty('password');

            createdAdminId = response.body.id;
        });

        it('should return 400 when creating admin with duplicate email', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validAdmin);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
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

        it('should return 400 when role is invalid', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validAdmin, email: 'other@test.com', role: 'INVALID_ROLE' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/admin', () => {
        it('should return list of active admins', async () => {
            const response = await request(app)
                .get(BASE_URL);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('email');
            expect(response.body[0]).not.toHaveProperty('password');
        });
    });

    describe('GET /api/saas/admin/:id', () => {
        it('should return admin by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdAdminId}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdAdminId);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 404 when admin not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PUT /api/saas/admin/:id', () => {
        it('should update admin with valid data', async () => {
            const updateData = {
                name: 'Admin Updated',
                role: 'SUPPORT'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.role).toBe(updateData.role);
            expect(response.body.email).toBe(validAdmin.email);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 400 when updating with invalid role', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdAdminId}`)
                .send({ role: 'INVALID' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PATCH /api/saas/admin/:id/archive', () => {
        it('should archive the admin', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`);

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
            expect(response.body).not.toHaveProperty('password');
        });

        it('should return 400 when archiving already archived admin', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdAdminId}/archive`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/admin (after archive)', () => {
        it('should not return archived admin in list', async () => {
            const response = await request(app)
                .get(BASE_URL);

            expect(response.status).toBe(200);

            const archivedAdmin = response.body.find(
                (admin: { id: string }) => admin.id === createdAdminId
            );
            expect(archivedAdmin).toBeUndefined();
        });
    });
});
