import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

import {
    setTenantGoalRepository,
    resetTenantGoalFactory
} from '../factories/TenantGoalServiceFactory.js';

import InMemoryTenantGoalRepository from '../repositories/in-memory/InMemoryTenantGoalRepository.js';

describe('TenantGoal Integration Tests', () => {
    const BASE_URL = '/api/tenant/dashboard/goals';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001';
    const ADMIN_USER_ID = '990e8400-e29b-41d4-a716-446655440004';
    let createdGoalId: string;

    let tenantGoalRepository: InMemoryTenantGoalRepository;

    const currentYear = new Date().getFullYear();

    // Auth token for ADMIN with TEST_TENANT_ID
    const adminToken = jwt.sign(
        { sub: ADMIN_USER_ID, email: 'admin@test.com', role: 'ADMIN', tenantId: TEST_TENANT_ID },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: '1h' }
    );

    // Auth token for ADMIN with OTHER_TENANT_ID
    const otherTenantToken = jwt.sign(
        { sub: 'other-admin-id', email: 'other@test.com', role: 'ADMIN', tenantId: OTHER_TENANT_ID },
        process.env.JWT_SECRET || 'default-secret',
        { expiresIn: '1h' }
    );

    const validGoal = {
        year: currentYear,
        month: 6,
        revenueCents: 1500000,
        membersCount: 150
    };

    beforeAll(async () => {
        tenantGoalRepository = new InMemoryTenantGoalRepository();
        setTenantGoalRepository(tenantGoalRepository);
    });

    beforeEach(() => {
        tenantGoalRepository.clear();
    });

    afterAll(() => {
        resetTenantGoalFactory();
    });

    // =========================================================================
    // POST /api/tenant/dashboard/goals
    // =========================================================================
    describe('POST /api/tenant/dashboard/goals', () => {
        it('should create a new goal with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.tenantId).toBe(TEST_TENANT_ID);
            expect(response.body.year).toBe(validGoal.year);
            expect(response.body.month).toBe(validGoal.month);
            expect(response.body.revenueCents).toBe(validGoal.revenueCents);
            expect(response.body.membersCount).toBe(validGoal.membersCount);

            createdGoalId = response.body.id;
        });

        it('should create a goal without membersCount', async () => {
            const goalWithoutMembers = {
                year: currentYear,
                month: 7,
                revenueCents: 2000000
            };

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(goalWithoutMembers);

            expect(response.status).toBe(201);
            expect(response.body.membersCount).toBeNull();
        });

        it('should return 409 when goal already exists for month/year', async () => {
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('meta');
        });

        it('should return 400 when month is invalid (< 1)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ...validGoal, month: 0 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when month is invalid (> 12)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ...validGoal, month: 13 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when revenueCents is zero or negative', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ...validGoal, revenueCents: 0 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({});

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should allow creating goal for different tenant with same month/year', async () => {
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${otherTenantToken}`)
                .send(validGoal);

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });

        it('should allow creating goal for same tenant with different month', async () => {
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ...validGoal, month: validGoal.month + 1 });

            expect(response.status).toBe(201);
            expect(response.body.month).toBe(validGoal.month + 1);
        });
    });

    // =========================================================================
    // GET /api/tenant/dashboard/goals
    // =========================================================================
    describe('GET /api/tenant/dashboard/goals', () => {
        beforeEach(async () => {
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ ...validGoal, month: 7 });
        });

        it('should return list of goals for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
        });

        it('should return goals sorted by year/month descending', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body[0].month).toBe(7);
            expect(response.body[1].month).toBe(6);
        });

        it('should return empty array when no goals exist for tenant', async () => {
            const noGoalsTenantToken = jwt.sign(
                { sub: 'no-goals-id', email: 'nogoals@test.com', role: 'ADMIN', tenantId: '770e8400-e29b-41d4-a716-446655440002' },
                process.env.JWT_SECRET || 'default-secret',
                { expiresIn: '1h' }
            );

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${noGoalsTenantToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should not return goals from other tenants', async () => {
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${otherTenantToken}`)
                .send({ ...validGoal, month: 8 });

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(2);
            expect(response.body.every((g: { tenantId: string }) => g.tenantId === TEST_TENANT_ID)).toBe(true);
        });
    });

    // =========================================================================
    // GET /api/tenant/dashboard/goals/:id
    // =========================================================================
    describe('GET /api/tenant/dashboard/goals/:id', () => {
        beforeEach(async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);
            createdGoalId = response.body.id;
        });

        it('should return goal by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdGoalId);
            expect(response.body.revenueCents).toBe(validGoal.revenueCents);
        });

        it('should return 404 when goal not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when goal belongs to different tenant', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${otherTenantToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/dashboard/goals/:id
    // =========================================================================
    describe('PUT /api/tenant/dashboard/goals/:id', () => {
        beforeEach(async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);
            createdGoalId = response.body.id;
        });

        it('should update goal with valid data', async () => {
            const updateData = {
                revenueCents: 2000000,
                membersCount: 200
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.revenueCents).toBe(updateData.revenueCents);
            expect(response.body.membersCount).toBe(updateData.membersCount);
        });

        it('should update only revenueCents', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ revenueCents: 1800000 });

            expect(response.status).toBe(200);
            expect(response.body.revenueCents).toBe(1800000);
            expect(response.body.membersCount).toBe(validGoal.membersCount);
        });

        it('should allow setting membersCount to null', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ membersCount: null });

            expect(response.status).toBe(200);
            expect(response.body.membersCount).toBeNull();
        });

        it('should return 404 when updating non-existent goal', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ revenueCents: 2000000 });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when revenueCents is zero or negative', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ revenueCents: -100 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when membersCount is negative', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ membersCount: -10 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when updating goal from different tenant', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${otherTenantToken}`)
                .send({ revenueCents: 2000000 });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // DELETE /api/tenant/dashboard/goals/:id
    // =========================================================================
    describe('DELETE /api/tenant/dashboard/goals/:id', () => {
        beforeEach(async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${adminToken}`)
                .send(validGoal);
            createdGoalId = response.body.id;
        });

        it('should delete goal successfully', async () => {
            const response = await request(app)
                .delete(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(204);

            // Verify deletion
            const getResponse = await request(app)
                .get(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(getResponse.status).toBe(404);
        });

        it('should return 404 when deleting non-existent goal', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .delete(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when deleting goal from different tenant', async () => {
            const response = await request(app)
                .delete(`${BASE_URL}/${createdGoalId}`)
                .set('Authorization', `Bearer ${otherTenantToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });
});
