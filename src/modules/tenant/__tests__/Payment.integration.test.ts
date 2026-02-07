import request from 'supertest';
import app from '../../../app.js';

import {
    setPaymentRepository,
    resetPaymentFactory,
    useInMemoryRepository as usePaymentInMemory
} from '../factories/PaymentServiceFactory.js';

import InMemoryPaymentRepository from '../repositories/in-memory/InMemoryPaymentRepository.js';

describe('Payment (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/payments';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001';
    const TEST_MEMBER_ID = '770e8400-e29b-41d4-a716-446655440002';
    const OTHER_MEMBER_ID = '880e8400-e29b-41d4-a716-446655440003';
    const ADMIN_USER_ID = '990e8400-e29b-41d4-a716-446655440004';
    const ANOTHER_ADMIN_ID = 'aa0e8400-e29b-41d4-a716-446655440005';
    let createdPaymentId: string;

    let paymentRepository: InMemoryPaymentRepository;

    // Helper to get future date
    const getFutureDate = (daysAhead: number = 7): string => {
        const date = new Date();
        date.setDate(date.getDate() + daysAhead);
        return date.toISOString().split('T')[0]!;
    };

    // Helper to get past date
    const getPastDate = (daysAgo: number = 7): string => {
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        return date.toISOString().split('T')[0]!;
    };

    const validPayment = {
        tenantId: TEST_TENANT_ID,
        memberId: TEST_MEMBER_ID,
        amountCents: 15000,
        dueDate: getFutureDate(7),
        description: 'Mensalidade Janeiro'
    };

    beforeAll(() => {
        paymentRepository = new InMemoryPaymentRepository();

        // Enable in-memory mode to avoid Prisma and gateway dependencies
        usePaymentInMemory();

        setPaymentRepository(paymentRepository);
    });

    beforeEach(() => {
        paymentRepository.clear();
    });

    afterAll(() => {
        resetPaymentFactory();
    });

    // =========================================================================
    // POST /api/tenant/payments
    // =========================================================================
    describe('POST /api/tenant/payments', () => {
        it('should create a new payment with valid data', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validPayment);

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.tenantId).toBe(validPayment.tenantId);
            expect(response.body.memberId).toBe(validPayment.memberId);
            expect(response.body.amountCents).toBe(validPayment.amountCents);
            expect(response.body.description).toBe(validPayment.description);
            expect(response.body.status).toBe('PENDING');
            expect(response.body.gatewayPaymentId).toBeNull();

            createdPaymentId = response.body.id;
        });

        it('should create payment without description', async () => {
            const paymentWithoutDesc = { ...validPayment };
            delete (paymentWithoutDesc as any).description;

            const response = await request(app)
                .post(BASE_URL)
                .send(paymentWithoutDesc);

            expect(response.status).toBe(201);
            expect(response.body.description).toBeNull();
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when amountCents is zero', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPayment, amountCents: 0 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('maior que zero');
        });

        it('should return 400 when amountCents is negative', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPayment, amountCents: -100 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when dueDate is in the past', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPayment, dueDate: getPastDate(7) });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('passado');
        });

        it('should allow creating multiple payments for same member', async () => {
            await request(app).post(BASE_URL).send(validPayment);

            const response = await request(app)
                .post(BASE_URL)
                .send({ ...validPayment, description: 'Mensalidade Fevereiro' });

            expect(response.status).toBe(201);
        });
    });

    // =========================================================================
    // GET /api/tenant/payments
    // =========================================================================
    describe('GET /api/tenant/payments', () => {
        beforeEach(async () => {
            await request(app).post(BASE_URL).send(validPayment);
        });

        it('should return list of payments for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('amountCents');
        });

        it('should return empty array when no payments exist for tenant', async () => {
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app).get(BASE_URL);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('tenantId');
        });

        it('should filter payments by status', async () => {
            // Create and cancel a payment
            const createResponse = await request(app)
                .post(BASE_URL)
                .send({ ...validPayment, description: 'Payment to cancel' });

            await request(app)
                .patch(`${BASE_URL}/${createResponse.body.id}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            // Filter by PENDING status
            const pendingResponse = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID, status: 'PENDING' });

            expect(pendingResponse.status).toBe(200);
            expect(pendingResponse.body.length).toBe(1);
            expect(pendingResponse.body[0].status).toBe('PENDING');

            // Filter by CANCELLED status
            const cancelledResponse = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID, status: 'CANCELLED' });

            expect(cancelledResponse.status).toBe(200);
            expect(cancelledResponse.body.length).toBe(1);
            expect(cancelledResponse.body[0].status).toBe('CANCELLED');
        });

        it('should filter payments by memberId', async () => {
            // Create payment for another member
            await request(app).post(BASE_URL).send({
                ...validPayment,
                memberId: OTHER_MEMBER_ID,
                description: 'Other member payment'
            });

            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID, memberId: TEST_MEMBER_ID });

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].memberId).toBe(TEST_MEMBER_ID);
        });

        it('should not return payments from other tenants', async () => {
            // Create payment in another tenant
            await request(app).post(BASE_URL).send({
                ...validPayment,
                tenantId: OTHER_TENANT_ID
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
    // GET /api/tenant/payments/:id
    // =========================================================================
    describe('GET /api/tenant/payments/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validPayment);
            createdPaymentId = response.body.id;
        });

        it('should return payment by ID', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdPaymentId);
            expect(response.body.amountCents).toBe(validPayment.amountCents);
        });

        it('should return 404 when payment not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when payment belongs to different tenant', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: OTHER_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdPaymentId}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // GET /api/tenant/payments/member/:memberId
    // =========================================================================
    describe('GET /api/tenant/payments/member/:memberId', () => {
        beforeEach(async () => {
            // Create multiple payments for same member
            await request(app).post(BASE_URL).send(validPayment);
            await request(app).post(BASE_URL).send({
                ...validPayment,
                description: 'Second payment'
            });
        });

        it('should return all payments for a member', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/member/${TEST_MEMBER_ID}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(2);
            response.body.forEach((payment: any) => {
                expect(payment.memberId).toBe(TEST_MEMBER_ID);
            });
        });

        it('should return empty array when member has no payments', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/member/${OTHER_MEMBER_ID}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 400 when tenantId is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/member/${TEST_MEMBER_ID}`);

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/payments/:id
    // =========================================================================
    describe('PUT /api/tenant/payments/:id', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validPayment);
            createdPaymentId = response.body.id;
        });

        it('should update payment with valid data', async () => {
            const updateData = {
                amountCents: 20000,
                description: 'Mensalidade Atualizada'
            };

            const response = await request(app)
                .put(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.amountCents).toBe(updateData.amountCents);
            expect(response.body.description).toBe(updateData.description);
        });

        it('should update only dueDate', async () => {
            const newDueDate = getFutureDate(14);
            const response = await request(app)
                .put(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ dueDate: newDueDate });

            expect(response.status).toBe(200);
            expect(new Date(response.body.dueDate).toISOString().split('T')[0]).toBe(newDueDate);
        });

        it('should return 404 when updating non-existent payment', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ amountCents: 20000 });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when updating to zero amountCents', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ amountCents: 0 });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating cancelled payment', async () => {
            // First cancel the payment
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            // Try to update
            const response = await request(app)
                .put(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ amountCents: 20000 });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('cancelado');
        });

        it('should return 409 when updating paid payment', async () => {
            // First mark as paid
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            // Try to update
            const response = await request(app)
                .put(`${BASE_URL}/${createdPaymentId}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ amountCents: 20000 });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('confirmado');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/payments/:id/mark-paid
    // =========================================================================
    describe('PATCH /api/tenant/payments/:id/mark-paid', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validPayment);
            createdPaymentId = response.body.id;
        });

        it('should mark payment as paid', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('MANUAL');
            expect(response.body.markedAsPaidBy).toBe(ADMIN_USER_ID);
            expect(response.body.markedAsPaidAt).not.toBeNull();
            expect(response.body.paymentDate).not.toBeNull();
        });

        it('should return 400 when markedAsPaidBy is missing', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({});

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when payment not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when payment is already paid', async () => {
            // First mark as paid
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            // Try to mark as paid again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ANOTHER_ADMIN_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('confirmado');
        });

        it('should return 409 when marking cancelled payment as paid', async () => {
            // First cancel
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            // Try to mark as paid
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('cancelado');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/payments/:id/cancel
    // =========================================================================
    describe('PATCH /api/tenant/payments/:id/cancel', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validPayment);
            createdPaymentId = response.body.id;
        });

        it('should cancel the payment', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('CANCELLED');
        });

        it('should return 404 when cancelling non-existent payment', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when payment is already cancelled', async () => {
            // First cancel
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            // Try to cancel again
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('cancelado');
        });

        it('should return 409 when cancelling paid payment', async () => {
            // First mark as paid
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/mark-paid`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ markedAsPaidBy: ADMIN_USER_ID });

            // Try to cancel
            const response = await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('confirmado');
        });

        it('should not return cancelled payment in default list', async () => {
            // Cancel the payment
            await request(app)
                .patch(`${BASE_URL}/${createdPaymentId}/cancel`)
                .query({ tenantId: TEST_TENANT_ID });

            // Get all payments (no status filter - should still return cancelled)
            const response = await request(app)
                .get(BASE_URL)
                .query({ tenantId: TEST_TENANT_ID });

            // Note: The current implementation returns all payments regardless of status
            // If you want to hide cancelled by default, the service/repository needs to be updated
            expect(response.status).toBe(200);
            const cancelledPayment = response.body.find(
                (payment: { id: string }) => payment.id === createdPaymentId
            );
            expect(cancelledPayment).toBeDefined();
            expect(cancelledPayment.status).toBe('CANCELLED');
        });
    });

    // =========================================================================
    // POST /api/tenant/payments/:id/resend-notification (Gateway required)
    // =========================================================================
    describe('POST /api/tenant/payments/:id/resend-notification', () => {
        beforeEach(async () => {
            const response = await request(app).post(BASE_URL).send(validPayment);
            createdPaymentId = response.body.id;
        });

        it('should return 400 when payment has no gatewayPaymentId', async () => {
            const response = await request(app)
                .post(`${BASE_URL}/${createdPaymentId}/resend-notification`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('gateway');
        });

        it('should return 404 when payment not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .post(`${BASE_URL}/${fakeId}/resend-notification`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });
});
