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

describe('SaasPlan Security Tests', () => {
    const BASE_URL = '/api/saas/plans';
    let planRepository: InMemorySaasPlanRepository;

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validPlan = {
        name: 'Security Test Plan',
        interval: 'MONTHLY',
        priceCents: 19900,
        paymentMethods: ['PIX', 'CREDIT_CARD']
    };

    beforeAll(() => {
        planRepository = new InMemorySaasPlanRepository();
        setSaasPlanRepository(planRepository);
    });

    afterAll(() => {
        resetSaasPlanFactory();
    });

    describe('Authentication', () => {
        it('should reject GET /api/saas/plans without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject POST /api/saas/plans without token (401)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validPlan);
            expect(response.status).toBe(401);
        });

        it('should reject PUT /api/saas/plans/:id without token (401)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .send({ name: 'Updated Plan' });
            expect(response.status).toBe(401);
        });

        it('should reject PATCH /api/saas/plans/:id/archive without token (401)', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/test-id/archive`);
            expect(response.status).toBe(401);
        });

        it('should reject request with invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
        });
    });

    describe('Authorization (RBAC)', () => {
        describe('GET /api/saas/plans (Read)', () => {
            it('should allow SUPER_ADMIN to access (200)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(200);
            });

            it('should allow SUPPORT to access (200)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(200);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });

            it('should deny USER role (403)', async () => {
                const token = generateToken('USER');
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });
        });

        describe('POST /api/saas/plans (Create)', () => {
            it('should allow SUPER_ADMIN to create (201)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send(validPlan);
                expect(response.status).toBe(201);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Another Plan' });
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Another Plan' });
                expect(response.status).toBe(403);
            });
        });

        describe('PUT /api/saas/plans/:id (Update)', () => {
            let createdPlanId: string;

            beforeAll(async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Plan to Update' });
                createdPlanId = response.body.id;
            });

            it('should allow SUPER_ADMIN to update (200)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .put(`${BASE_URL}/${createdPlanId}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ name: 'Updated Plan' });
                expect(response.status).toBe(200);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .put(`${BASE_URL}/${createdPlanId}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ name: 'Updated Plan' });
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .put(`${BASE_URL}/${createdPlanId}`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ name: 'Updated Plan' });
                expect(response.status).toBe(403);
            });
        });

        describe('PATCH /api/saas/plans/:id/archive (Archive)', () => {
            let createdPlanId: string;

            beforeAll(async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Plan to Archive' });
                createdPlanId = response.body.id;
            });

            it('should allow SUPER_ADMIN to archive (200)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .patch(`${BASE_URL}/${createdPlanId}/archive`)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(200);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const createResponse = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Another Plan to Archive' });

                const supportToken = generateToken('SUPPORT');
                const response = await request(app)
                    .patch(`${BASE_URL}/${createResponse.body.id}/archive`)
                    .set('Authorization', `Bearer ${supportToken}`);
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const createResponse = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ ...validPlan, name: 'Yet Another Plan to Archive' });

                const adminToken = generateToken('ADMIN');
                const response = await request(app)
                    .patch(`${BASE_URL}/${createResponse.body.id}/archive`)
                    .set('Authorization', `Bearer ${adminToken}`);
                expect(response.status).toBe(403);
            });
        });
    });

    describe('Rate Limiting', () => {
        it('should be skipped in test environment', async () => {
            const token = generateToken('SUPER_ADMIN');

            // Make multiple requests (rate limiter is skipped in test env)
            for (let i = 0; i < 10; i++) {
                const response = await request(app)
                    .get(BASE_URL)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).not.toBe(429);
            }
        });
    });
});
