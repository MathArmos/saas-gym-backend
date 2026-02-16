import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

import {
    setMemberRepository,
    setPlanRepository as setMemberPlanRepository,
    resetMemberFactory,
    useInMemoryRepository as useMemberInMemory,
    setMemberGatewayAdapter
} from '../factories/MemberServiceFactory.js';
import { IMemberPaymentGateway } from '../services/MemberService.js';

import {
    setPlanRepository,
    resetPlanFactory
} from '../factories/PlanServiceFactory.js';

import {
    setModalityRepository,
    resetModalityFactory
} from '../factories/ModalityServiceFactory.js';

import InMemoryMemberRepository from '../repositories/in-memory/InMemoryMemberRepository.js';
import InMemoryPlanRepository from '../repositories/in-memory/InMemoryPlanRepository.js';
import InMemoryModalityRepository from '../repositories/in-memory/InMemoryModalityRepository.js';

// Mock do gateway adapter
class MockMemberGatewayAdapter implements IMemberPaymentGateway {
    async createCustomerAndSubscription(
        member: any,
        plan: any,
        gateway: any
    ): Promise<{ customerId: string; subscriptionId: string }> {
        return {
            customerId: 'mock-customer-id',
            subscriptionId: 'mock-subscription-id'
        };
    }
}

describe('Member (Tenant) Integration Tests', () => {
    const BASE_URL = '/api/tenant/members';
    const TEST_TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';
    const OTHER_TENANT_ID = '660e8400-e29b-41d4-a716-446655440001';
    let createdMemberId: string;
    let planId: string;
    let modalityId: string;

    let memberRepository: InMemoryMemberRepository;
    let planRepository: InMemoryPlanRepository;
    let modalityRepository: InMemoryModalityRepository;

    // Helper to generate JWT tokens
    const generateToken = (role: string = 'ADMIN', tenantId: string = TEST_TENANT_ID) => {
        return jwt.sign(
            { sub: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validModality = {
        name: 'Musculação'
    };

    const validPlan = {
        name: 'Plano Mensal',
        description: 'Acesso completo mensal',
        priceCents: 15000,
        interval: 'MONTHLY',
        trialDays: 7
    };

    const validMember = {
        name: 'João Silva',
        cpf: '12345678901',
        birthDate: '1990-01-01',
        phone: '11999999999',
        email: 'joao@email.com',
        paymentMethod: 'PIX'
    };

    beforeAll(async () => {
        memberRepository = new InMemoryMemberRepository();
        planRepository = new InMemoryPlanRepository();
        modalityRepository = new InMemoryModalityRepository();

        // Enable in-memory mode to avoid PrismaGatewayConfigRepository
        useMemberInMemory();

        setMemberRepository(memberRepository);
        setMemberPlanRepository(planRepository); // For MemberService
        setPlanRepository(planRepository); // For PlanService
        setModalityRepository(modalityRepository);
        setMemberGatewayAdapter(new MockMemberGatewayAdapter()); // Mock payment gateway

        // Create modality
        const token = generateToken();
        const modalityResponse = await request(app)
            .post('/api/tenant/modalities')
            .set('Authorization', `Bearer ${token}`)
            .send(validModality);
        modalityId = modalityResponse.body.id;

        // Create plan
        const planResponse = await request(app)
            .post('/api/tenant/plans')
            .set('Authorization', `Bearer ${token}`)
            .send({ ...validPlan, modalityId });
        planId = planResponse.body.id;
    });

    beforeEach(() => {
        memberRepository.clear();
    });

    afterAll(() => {
        resetMemberFactory();
        resetPlanFactory();
        resetModalityFactory();
    });

    // =========================================================================
    // POST /api/tenant/members
    // =========================================================================
    describe('POST /api/tenant/members', () => {
        it('should create a new member with valid data', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.name).toBe(validMember.name);
            expect(response.body.cpf).toBe(validMember.cpf);
            expect(response.body.email).toBe(validMember.email);
            expect(response.body.planId).toBe(planId);
            expect(response.body.status).toBe('PENDING');
            expect(response.body.paymentMethod).toBe(validMember.paymentMethod);

            createdMemberId = response.body.id;
        });

        it('should return 409 when creating member with duplicate email', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId, cpf: '98765432100' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when creating member with duplicate CPF', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId, email: 'outro@email.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('CPF');
        });

        it('should return 404 when plan does not exist', async () => {
            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId: '00000000-0000-0000-0000-000000000000' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Plano');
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

        it('should allow creating member with optional fields', async () => {
            const memberWithOptionals = {
                ...validMember,
                planId,
                email: 'outro@email.com',
                cpf: '98765432100',
                gender: 'MALE',
                address: 'Rua Teste',
                addressNumber: '123',
                postalCode: '12345678',
                mobilePhone: '11988888888',
                serialCatraca: 'CAT001'
            };

            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send(memberWithOptionals);

            expect(response.status).toBe(201);
            expect(response.body.gender).toBe('MALE');
            expect(response.body.address).toBe('Rua Teste');
            expect(response.body.serialCatraca).toBe('CAT001');
        });

        it('should return 409 when creating member with duplicate serialCatraca', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ 
                ...validMember, 
                planId,
                serialCatraca: 'CAT001' 
            });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ 
                    ...validMember, 
                    planId,
                    email: 'outro@email.com',
                    cpf: '98765432100',
                    serialCatraca: 'CAT001' 
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Serial');
        });

        it('should allow creating member in different tenant with same email', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });

            // Create modality and plan for other tenant (using token for OTHER_TENANT_ID)
            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .set('Authorization', `Bearer ${otherToken}`)
                .send(validModality);

            const otherPlanResponse = await request(app)
                .post('/api/tenant/plans')
                .set('Authorization', `Bearer ${otherToken}`)
                .send({
                    ...validPlan,
                    modalityId: otherModalityResponse.body.id
                });

            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${otherToken}`)
                .send({
                    ...validMember,
                    planId: otherPlanResponse.body.id
                });

            expect(response.status).toBe(201);
            expect(response.body.tenantId).toBe(OTHER_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/members
    // =========================================================================
    describe('GET /api/tenant/members', () => {
        beforeEach(async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });
        });

        it('should return list of active members for tenant', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('name');
        });

        it('should return empty array when no members exist for tenant', async () => {
            // Use token from OTHER tenant (no members created there)
            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${otherToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app).get(BASE_URL);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        it('should not return members from other tenants', async () => {
            const token = generateToken();
            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .set('Authorization', `Bearer ${otherToken}`)
                .send(validModality);

            const otherPlanResponse = await request(app)
                .post('/api/tenant/plans')
                .set('Authorization', `Bearer ${otherToken}`)
                .send({
                    ...validPlan,
                    modalityId: otherModalityResponse.body.id
                });

            await request(app).post(BASE_URL).set('Authorization', `Bearer ${otherToken}`).send({
                ...validMember,
                email: 'outro@email.com',
                cpf: '98765432100',
                planId: otherPlanResponse.body.id
            });

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].tenantId).toBe(TEST_TENANT_ID);
        });
    });

    // =========================================================================
    // GET /api/tenant/members/:id
    // =========================================================================
    describe('GET /api/tenant/members/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });
            createdMemberId = response.body.id;
        });

        it('should return member by ID', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${createdMemberId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdMemberId);
            expect(response.body.name).toBe(validMember.name);
        });

        it('should return 404 when member not found', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when member belongs to different tenant', async () => {
            // Create member in different tenant
            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const otherModalityResponse = await request(app)
                .post('/api/tenant/modalities')
                .set('Authorization', `Bearer ${otherToken}`)
                .send(validModality);
            const otherPlanResponse = await request(app)
                .post('/api/tenant/plans')
                .set('Authorization', `Bearer ${otherToken}`)
                .send({ ...validPlan, modalityId: otherModalityResponse.body.id });
            const otherMemberResponse = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${otherToken}`)
                .send({ ...validMember, planId: otherPlanResponse.body.id, email: 'other@email.com', cpf: '98765432100' });

            // Try to access with original tenant's token
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/${otherMemberResponse.body.id}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app)
                .get(`${BASE_URL}/${createdMemberId}`);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PUT /api/tenant/members/:id
    // =========================================================================
    describe('PUT /api/tenant/members/:id', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });
            createdMemberId = response.body.id;
        });

        it('should update member with valid data', async () => {
            const updateData = {
                name: 'João Silva Atualizado',
                phone: '11988888888'
            };

            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${createdMemberId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send(updateData);

            expect(response.status).toBe(200);
            expect(response.body.name).toBe(updateData.name);
            expect(response.body.phone).toBe(updateData.phone);
        });

        it('should return 404 when updating non-existent member', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${fakeId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ name: 'New Name' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when updating to duplicate email', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({
                ...validMember,
                email: 'outro@email.com',
                cpf: '98765432100',
                planId
            });

            const response = await request(app)
                .put(`${BASE_URL}/${createdMemberId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ email: 'outro@email.com' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Email');
        });

        it('should return 409 when updating to duplicate serialCatraca', async () => {
            const token = generateToken();
            await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({
                ...validMember,
                email: 'outro@email.com',
                cpf: '98765432100',
                serialCatraca: 'CAT002',
                planId
            });

            const response = await request(app)
                .put(`${BASE_URL}/${createdMemberId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ serialCatraca: 'CAT002' });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Serial');
        });

        it('should return 404 when updating to non-existent plan', async () => {
            const token = generateToken();
            const response = await request(app)
                .put(`${BASE_URL}/${createdMemberId}`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID })
                .send({ planId: '00000000-0000-0000-0000-000000000000' });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Plano');
        });
    });

    // =========================================================================
    // DELETE /api/tenant/members/:id/cancel
    // =========================================================================
    describe('DELETE /api/tenant/members/:id/cancel', () => {
        beforeEach(async () => {
            const token = generateToken();
            const response = await request(app).post(BASE_URL).set('Authorization', `Bearer ${token}`).send({ ...validMember, planId });
            createdMemberId = response.body.id;
        });

        it('should cancel the member', async () => {
            const token = generateToken();
            const response = await request(app)
                .delete(`${BASE_URL}/${createdMemberId}/cancel`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('CANCELLED');
        });

        it('should return 404 when cancelling non-existent member', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const token = generateToken();
            const response = await request(app)
                .delete(`${BASE_URL}/${fakeId}/cancel`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when cancelling already cancelled member', async () => {
            const token = generateToken();
            await request(app)
                .delete(`${BASE_URL}/${createdMemberId}/cancel`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            const response = await request(app)
                .delete(`${BASE_URL}/${createdMemberId}/cancel`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('cancelado');
        });

        it('should not return cancelled member in list', async () => {
            const token = generateToken();
            await request(app)
                .delete(`${BASE_URL}/${createdMemberId}/cancel`)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            const response = await request(app)
                .get(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .query({ tenantId: TEST_TENANT_ID });

            expect(response.status).toBe(200);
            const cancelledMember = response.body.find(
                (member: { id: string }) => member.id === createdMemberId
            );
            expect(cancelledMember).toBeUndefined();
        });
    });
});
