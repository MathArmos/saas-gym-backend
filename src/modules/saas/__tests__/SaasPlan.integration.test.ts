import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Factory imports
import {
    setSaasPlanRepository,
    resetSaasPlanFactory
} from '../factories/SaasPlanServiceFactory.js';

// Repository imports
import InMemorySaasPlanRepository from '../repositories/in-memory/InMemorySaasPlanRepository.js';

describe('SaasPlan Integration Tests', () => {
    const BASE_URL = '/api/saas/plans';
    let createdPlanId: string;
    let authToken: string;

    // Shared repository instance
    let planRepository: InMemorySaasPlanRepository;

    const validPlan = {
        name: 'Premium',
        interval: 'MONTHLY',
        priceCents: 19900,
        paymentMethods: ['PIX', 'CREDIT_CARD', 'BOLETO']
    };

    beforeAll(() => {
        // Create and inject in-memory repository
        planRepository = new InMemorySaasPlanRepository();
        setSaasPlanRepository(planRepository);

        // Generate auth token for SUPER_ADMIN
        authToken = jwt.sign(
            { id: 'test-admin-id', email: 'admin@test.com', role: 'SUPER_ADMIN' },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    });

    afterAll(() => {
        // Reset factory to avoid state leaking to other test suites
        resetSaasPlanFactory();
    });

    describe('POST /api/saas/plans', () => {
        it('should create a new plan with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`)
                .send(validPlan);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe(validPlan.name);
            expect(response.body.interval).toBe(validPlan.interval);
            expect(response.body.priceCents).toBe(validPlan.priceCents);
            expect(response.body.isActive).toBe(true);

            createdPlanId = response.body.id;
        });

        it('should return 409 when creating duplicate plan (same name + interval)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`)
                .send(validPlan);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ name: 'Test' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when interval is invalid', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ ...validPlan, name: 'Other Plan', interval: 'INVALID' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/plans', () => {
        it('should return list of active plans', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('name');
        });
    });

    describe('GET /api/saas/plans/:id', () => {
        it('should return plan by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdPlanId);
            expect(response.body.name).toBe(validPlan.name);
        });

        it('should return 404 when plan not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PUT /api/saas/plans/:id', () => {
        it('should update plan with valid data', async () => {
            const updateData = {
                name: 'Premium Updated',
                priceCents: 29900
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.priceCents).toBe(updateData.priceCents);
            expect(response.body.interval).toBe(validPlan.interval);
        });

        it('should return 400 when updating to invalid interval', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdPlanId}`)
                .set('Authorization', `Bearer ${authToken}`)
                .send({ interval: 'INVALID' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PATCH /api/saas/plans/:id/archive', () => {
        it('should archive the plan', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);
            expect(response.body.isActive).toBe(false);
        });

        it('should return 409 when archiving already archived plan', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPlanId}/archive`)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/plans (after archive)', () => {
        it('should not return archived plan in list', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${authToken}`);

            expect(response.status).toBe(200);

            const archivedPlan = response.body.find(
                (plan: { id: string }) => plan.id === createdPlanId
            );
            expect(archivedPlan).toBeUndefined();
        });
    });
});
