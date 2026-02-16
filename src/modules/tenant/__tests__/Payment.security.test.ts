import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';
import {
    resetPaymentFactory,
    useInMemoryRepository,
    setPaymentRepository
} from '../factories/PaymentServiceFactory.js';
import InMemoryPaymentRepository from '../repositories/in-memory/InMemoryPaymentRepository.js';

describe('Payment Security Tests', () => {
    const BASE_URL = '/api/tenant/payments';
    const TENANT_1_ID = '11111111-1111-1111-8111-111111111111';
    const TENANT_2_ID = '22222222-2222-2222-8222-222222222222';
    const TEST_MEMBER_ID = '770e8400-e29b-41d4-a716-446655440002';
    const ADMIN_USER_ID = '990e8400-e29b-41d4-a716-446655440004';

    let paymentRepository: InMemoryPaymentRepository;

    const getFutureDate = (daysAhead: number = 7): string => {
        const date = new Date();
        date.setDate(date.getDate() + daysAhead);
        return date.toISOString().split('T')[0]!;
    };

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    beforeAll(() => {
        paymentRepository = new InMemoryPaymentRepository();
        useInMemoryRepository();
        setPaymentRepository(paymentRepository);
    });

    beforeEach(() => {
        paymentRepository.clear();
    });

    afterAll(() => {
        resetPaymentFactory();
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
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7)
                });
            expect(response.status).toBe(401);
        });

        it('should reject PUT request without token (401)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/some-id`)
                .send({ amountCents: 20000 });
            expect(response.status).toBe(401);
        });

        it('should reject PATCH mark-paid without token (401)', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/some-id/mark-paid`)
                .send({ markedAsPaidBy: ADMIN_USER_ID });
            expect(response.status).toBe(401);
        });

        it('should reject PATCH cancel without token (401)', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/some-id/cancel`);
            expect(response.status).toBe(401);
        });

        it('should reject resend-notification without token (401)', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/some-id/resend-notification`);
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
        it('should allow ADMIN to list payments (200)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should allow SUPER_ADMIN to list payments with tenantId query (200)', async () => {
            const token = generateToken('SUPER_ADMIN');
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TENANT_1_ID })
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
        });

        it('should deny USER role from creating payment (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7)
                });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from listing payments (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should deny USER role from updating payment (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .put(`${BASE_URL}/some-id`)
                .set('Authorization', `Bearer ${token}`)
                .send({ amountCents: 20000 });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from marking payment as paid (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/some-id/mark-paid`)
                .set('Authorization', `Bearer ${token}`)
                .send({ markedAsPaidBy: ADMIN_USER_ID });
            expect(response.status).toBe(403);
        });

        it('should deny USER role from cancelling payment (403)', async () => {
            const token = generateToken('USER', TENANT_1_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/some-id/cancel`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(403);
        });

        it('should deny SUPPORT role from creating payment (403)', async () => {
            const token = generateToken('SUPPORT', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7)
                });
            expect(response.status).toBe(403);
        });
    });

    // =========================================================================
    // IDOR Protection (Tenant-scoped) Tests
    // =========================================================================
    describe('IDOR Protection (Tenant-scoped)', () => {
        let paymentTenant1Id: string;

        beforeEach(async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .set('x-idempotency-key', `test-payment-idor-${Date.now()}`)
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7),
                    description: 'Tenant 1 Payment'
                });
            paymentTenant1Id = response.body.id;
        });

        it('should prevent cross-tenant access on getById (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .get(`${BASE_URL}/${paymentTenant1Id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(404);
        });

        it('should prevent cross-tenant update (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .put(`${BASE_URL}/${paymentTenant1Id}`)
                .set('Authorization', `Bearer ${token}`)
                .send({ amountCents: 99999 });
            expect(response.status).toBe(404);
        });

        it('should prevent cross-tenant mark-as-paid (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/${paymentTenant1Id}/mark-paid`)
                .set('Authorization', `Bearer ${token}`)
                .send({ markedAsPaidBy: ADMIN_USER_ID });
            expect(response.status).toBe(404);
        });

        it('should prevent cross-tenant cancel (404)', async () => {
            const token = generateToken('ADMIN', TENANT_2_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/${paymentTenant1Id}/cancel`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(404);
        });

        it('should not return payments from other tenants on getAll', async () => {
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
                .get(`${BASE_URL}/${paymentTenant1Id}`)
                .set('Authorization', `Bearer ${token}`);
            expect(response.status).toBe(200);
            expect(response.body.id).toBe(paymentTenant1Id);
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
            expect(response.body.error).toContain('Tenant nao identificado');
        });

        it('should inject tenantId from token on create (not from body)', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .set('x-idempotency-key', 'test-idempotency-inject-tenantid')
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7)
                });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(TENANT_1_ID);
        });

        it('should ignore tenantId from body and use JWT tenantId', async () => {
            const token = generateToken('ADMIN', TENANT_1_ID);
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .set('x-idempotency-key', 'test-idempotency-ignore-body-tenantid')
                .send({
                    memberId: TEST_MEMBER_ID,
                    amountCents: 15000,
                    dueDate: getFutureDate(7),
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
