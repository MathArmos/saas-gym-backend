import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import {
    resetTenantGoalFactory,
    setTenantGoalRepository
} from '../factories/TenantGoalServiceFactory.js';
import InMemoryTenantGoalRepository from '../repositories/in-memory/InMemoryTenantGoalRepository.js';

describe('TenantGoal Security Tests', () => {
    const BASE_URL = '/api/tenant/dashboard/goals';
    const TENANT_1_ID = '11111111-1111-1111-8111-111111111111';
    const TENANT_2_ID = '22222222-2222-2222-8222-222222222222';

    let tenantGoalRepository: InMemoryTenantGoalRepository;

    const currentYear = new Date().getFullYear();

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'default-secret',
            { expiresIn: '1h' }
        );
    };

    const validGoal = {
        year: currentYear,
        month: 6,
        revenueCents: 1500000,
        membersCount: 150
    };

    beforeAll(() => {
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
    // Authentication Tests
    // =========================================================================
    describe('Authentication', () => {
        it('should reject GET request without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject POST request without token (401)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validGoal);
            expect(response.status).toBe(401);
        });

        it('should reject PUT request without token (401)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/some-id`)
                .send({ revenueCents: 2000000 });
            expect(response.status).toBe(401);
        });

        it('should reject DELETE request without token (401)', async () => {
            const response = await request(app)
                .delete(`${BASE_URL}/some-id`);
            expect(response.status).toBe(401);
        });

        it('should reject invalid token (401)', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', 'Bearer invalid-token');
            expect(response.status).toBe(401);
        });
    });

    // =========================================================================
    // Authorization (RBAC) Tests
    // =========================================================================
    describe('Authorization (RBAC)', () => {
        it('should allow ADMIN to list goals (200)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should allow SUPER_ADMIN to list goals with tenantId query (200)', async () => {
            const token = generateToken('SUPER_ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TENANT_1_ID })
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role from creating goal (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validGoal);
            expect(response.status).toBe(403);
        });

        it('should deny USER role from listing goals (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should deny USER role from updating goal (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .put(`${BASE_URL}/some-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ revenueCents: 2000000 });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from deleting goal (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .delete(`${BASE_URL}/some-id`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should deny SUPPORT role from creating goal (403)', async () => {
            const token = generateToken('SUPPORT', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validGoal);
            expect(response.status).toBe(403);
        });
    });

    // =========================================================================
    // IDOR Protection (Tenant-scoped) Tests
    // =========================================================================
    describe('IDOR Protection (Tenant-scoped)', () => {
        let goalTenant1Id: string;

        beforeEach(async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validGoal);
            goalTenant1Id = response.body.id;
        });

        it('should prevent cross-tenant access on getById (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${goalTenant1Id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(404);
        });

        it('should prevent cross-tenant update (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .put(`${BASE_URL}/${goalTenant1Id}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ revenueCents: 9999999 });
            expect(response.status).toBe(404);
        });

        it('should prevent cross-tenant delete (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .delete(`${BASE_URL}/${goalTenant1Id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(404);
        });

        it('should not return goals from other tenants on getAll', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });

        it('should allow same-tenant access on getById (200)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${goalTenant1Id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
            expect(response.body.id).toBe(goalTenant1Id);
        });
    });

    // =========================================================================
    // Tenant Validation Tests
    // =========================================================================
    describe('Tenant Validation', () => {
        it('should reject request without tenantId in token (403)', async () => {
            const token = generateToken('ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should inject tenantId from token on create (not from body)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(validGoal);

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(TENANT_1_ID);
        });

        it('should ignore tenantId from body and use JWT tenantId', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    ...validGoal,
                    tenantId: TENANT_2_ID
                });

            // Controller overrides tenantId from JWT - body tenantId is ignored
            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(TENANT_1_ID);
        });

        it('should require tenantId query param for SUPER_ADMIN', async () => {
            const token = generateToken('SUPER_ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            // resolveTenantId middleware requires tenantId query for SUPER_ADMIN
            expect(response.status).toBe(400);
            expect(response.body.error).toContain('tenantId');
        });
    });
});
