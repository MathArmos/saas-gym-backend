import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

import {
    setMemberRepository,
    setPlanRepository as setMemberPlanRepository,
    resetMemberFactory,
    useInMemoryRepository as useMemberInMemory,
    setMemberGatewayAdapter,
    setGatewayConfigRepository
} from '../factories/MemberServiceFactory.js';
import { IMemberPaymentGateway } from '../services/MemberService.js';
import { MemberStatus, PaymentMethod } from '../models/enums.js';
import { InMemoryGatewayConfigRepository } from '../repositories/in-memory/InMemoryGatewayConfigRepository.js';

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
    async createCustomer(member: any, gateway: any): Promise<{ customerId: string }> {
        return { customerId: 'mock-customer-id' };
    }

    async createSubscription(member: any, plan: any, customerId: string, gateway: any): Promise<{ subscriptionId: string }> {
        return { subscriptionId: 'mock-subscription-id' };
    }
}

// Mock que falha apenas na criação da subscription
class MockGatewayAdapterSubscriptionFails implements IMemberPaymentGateway {
    async createCustomer(member: any, gateway: any): Promise<{ customerId: string }> {
        return { customerId: 'mock-customer-id' };
    }

    async createSubscription(member: any, plan: any, customerId: string, gateway: any): Promise<{ subscriptionId: string }> {
        throw new Error('Gateway subscription error');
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
        cpf: '52998224725',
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
                .send({ ...validMember, planId, cpf: '11144477735' });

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
                cpf: '11144477735',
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
                    cpf: '11144477735',
                    serialCatraca: 'CAT001' 
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Serial');
        });

        it('should save gatewayCustomerId even when subscription creation fails', async () => {
            const gatewayConfigRepo = new InMemoryGatewayConfigRepository();
            await gatewayConfigRepo.create({
                tenantId: TEST_TENANT_ID,
                provider: 'ASAAS',
                apiKey: 'test-api-key',
                environment: 'SANDBOX'
            });
            setMemberGatewayAdapter(new MockGatewayAdapterSubscriptionFails());
            setGatewayConfigRepository(gatewayConfigRepo);

            const token = generateToken();
            const response = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId, email: 'partial@email.com', cpf: '35645215001' });

            expect(response.status).toBe(201);
            expect(response.body.gatewayCustomerId).toBe('mock-customer-id');
            expect(response.body.gatewaySubscriptionId).toBeNull();

            // Restore original adapter
            setMemberGatewayAdapter(new MockMemberGatewayAdapter());
            setGatewayConfigRepository(null);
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
                cpf: '11144477735',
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
                .send({ ...validMember, planId: otherPlanResponse.body.id, email: 'other@email.com', cpf: '11144477735' });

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
                cpf: '11144477735',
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
                cpf: '11144477735',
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

    // =========================================================================
    // GET /api/tenant/members/pending-sync
    // =========================================================================
    describe('GET /api/tenant/members/pending-sync', () => {
        it('should return empty array when no ACTIVE members without gateway ID exist', async () => {
            const token = generateToken();
            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(0);
        });

        it('should return ACTIVE members with null gatewayCustomerId', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            // Promote to ACTIVE (simulating payment webhook confirmation)
            await memberRepository.update(createRes.body.id, TEST_TENANT_ID, { status: MemberStatus.ACTIVE });

            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBe(1);
            expect(response.body[0].id).toBe(createRes.body.id);
            expect(response.body[0].gatewayCustomerId).toBeNull();
            expect(response.body[0].status).toBe('ACTIVE');
        });

        it('should not include PENDING members (only ACTIVE)', async () => {
            const token = generateToken();
            // Member created with PENDING status (default) — must not appear
            await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });

        it('should not include CANCELLED members even without gatewayCustomerId', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            // Promote to ACTIVE, then cancel
            await memberRepository.update(createRes.body.id, TEST_TENANT_ID, { status: MemberStatus.ACTIVE });
            await request(app)
                .delete(`${BASE_URL}/${createRes.body.id}/cancel`)
                .set('Authorization', `Bearer ${token}`);

            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });

        it('should return ACTIVE members with customerId but no subscriptionId (partial sync)', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            await memberRepository.update(createRes.body.id, TEST_TENANT_ID, { status: MemberStatus.ACTIVE });
            // Estado parcial: tem customer mas não tem subscription
            await memberRepository.updateGatewayIds(createRes.body.id, TEST_TENANT_ID, 'cus_partial');

            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(1);
            expect(response.body[0].gatewayCustomerId).toBe('cus_partial');
            expect(response.body[0].gatewaySubscriptionId).toBeNull();
        });

        it('should not return ACTIVE members that already have a gatewayCustomerId', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            // Set gateway IDs and promote to ACTIVE
            await memberRepository.update(createRes.body.id, TEST_TENANT_ID, { status: MemberStatus.ACTIVE });
            await memberRepository.updateGatewayIds(createRes.body.id, TEST_TENANT_ID, 'cus_xxx', 'sub_xxx');

            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });

        it('should not return members from other tenants (multi-tenant isolation)', async () => {
            // Create ACTIVE member for TEST_TENANT
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });
            await memberRepository.update(createRes.body.id, TEST_TENANT_ID, { status: MemberStatus.ACTIVE });

            // OTHER_TENANT queries pending-sync — must see nothing
            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const response = await request(app)
                .get(`${BASE_URL}/pending-sync`)
                .set('Authorization', `Bearer ${otherToken}`);

            expect(response.status).toBe(200);
            expect(response.body.length).toBe(0);
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app).get(`${BASE_URL}/pending-sync`);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });
    });

    // =========================================================================
    // PATCH /api/tenant/members/:id/sync-gateway
    // =========================================================================
    describe('PATCH /api/tenant/members/:id/sync-gateway', () => {
        it('should return 200 with idempotency message when member already has gateway IDs', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            // Simulate member already synced
            await memberRepository.updateGatewayIds(
                createRes.body.id, TEST_TENANT_ID, 'cus_existing', 'sub_existing'
            );

            const response = await request(app)
                .patch(`${BASE_URL}/${createRes.body.id}/sync-gateway`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(200);
            expect(response.body.gatewayCustomerId).toBe('cus_existing');
            expect(response.body.message).toBe('Membro ja esta sincronizado com o gateway');
        });

        it('should return 404 when member does not exist', async () => {
            const fakeId = '00000000-0000-0000-0000-000000000000';
            const token = generateToken();
            const response = await request(app)
                .patch(`${BASE_URL}/${fakeId}/sync-gateway`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when member is CANCELLED', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            await request(app)
                .delete(`${BASE_URL}/${createRes.body.id}/cancel`)
                .set('Authorization', `Bearer ${token}`);

            const response = await request(app)
                .patch(`${BASE_URL}/${createRes.body.id}/sync-gateway`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 409 when no gateway is configured for the tenant', async () => {
            // In-memory mode: _gatewayConfigRepository is undefined → ConflictError
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            const response = await request(app)
                .patch(`${BASE_URL}/${createRes.body.id}/sync-gateway`)
                .set('Authorization', `Bearer ${token}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 404 when member belongs to a different tenant', async () => {
            const token = generateToken();
            const createRes = await request(app)
                .post(BASE_URL)
                .set('Authorization', `Bearer ${token}`)
                .send({ ...validMember, planId });

            const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
            const response = await request(app)
                .patch(`${BASE_URL}/${createRes.body.id}/sync-gateway`)
                .set('Authorization', `Bearer ${otherToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 401 when auth token is not provided', async () => {
            const response = await request(app)
                .patch(`${BASE_URL}/some-id/sync-gateway`);

            expect(response.status).toBe(401);
            expect(response.body).toHaveProperty('error');
        });

        describe('with gateway configured for tenant', () => {
            let gatewayConfigRepo: InMemoryGatewayConfigRepository;

            beforeAll(async () => {
                gatewayConfigRepo = new InMemoryGatewayConfigRepository();
                await gatewayConfigRepo.create({
                    tenantId: TEST_TENANT_ID,
                    provider: 'MOCK',
                    apiKey: 'test-api-key',
                    environment: 'SANDBOX'
                });
                setGatewayConfigRepository(gatewayConfigRepo);
            });

            afterAll(() => {
                setGatewayConfigRepository(null);
            });

            it('should sync member and fill gatewayCustomerId and gatewaySubscriptionId', async () => {
                // Create member directly in repo to simulate creation during gateway outage
                const member = await memberRepository.create({
                    tenantId: TEST_TENANT_ID,
                    name: 'Sync Test Member',
                    cpf: '11122233344',
                    birthDate: '1990-01-01' as any,
                    phone: '11999999999',
                    email: 'sync-test@email.com',
                    planId,
                    paymentMethod: PaymentMethod.PIX
                });

                expect(member.gatewayCustomerId).toBeNull();

                const token = generateToken();
                const response = await request(app)
                    .patch(`${BASE_URL}/${member.id}/sync-gateway`)
                    .set('Authorization', `Bearer ${token}`);

                expect(response.status).toBe(200);
                expect(response.body.id).toBe(member.id);
                expect(response.body.gatewayCustomerId).toBe('mock-customer-id');
                expect(response.body.gatewaySubscriptionId).toBe('mock-subscription-id');
                expect(response.body).not.toHaveProperty('message');
            });

            it('should complete partial sync when member has customerId but no subscriptionId', async () => {
                const member = await memberRepository.create({
                    tenantId: TEST_TENANT_ID,
                    name: 'Partial Sync Member',
                    cpf: '22233344455',
                    birthDate: '1990-01-01' as any,
                    phone: '11999999999',
                    email: 'partial-sync@email.com',
                    planId,
                    paymentMethod: PaymentMethod.PIX
                });

                // Simula estado parcial: customer criado, subscription falhou
                await memberRepository.updateGatewayIds(member.id, TEST_TENANT_ID, 'cus_partial');
                const partial = await memberRepository.findById(member.id, TEST_TENANT_ID);
                expect(partial?.gatewayCustomerId).toBe('cus_partial');
                expect(partial?.gatewaySubscriptionId).toBeNull();

                const token = generateToken();
                const response = await request(app)
                    .patch(`${BASE_URL}/${member.id}/sync-gateway`)
                    .set('Authorization', `Bearer ${token}`);

                expect(response.status).toBe(200);
                expect(response.body.gatewayCustomerId).toBe('cus_partial');
                expect(response.body.gatewaySubscriptionId).toBe('mock-subscription-id');
                expect(response.body).not.toHaveProperty('message');
            });

            it('should return 409 when gateway is configured but has no entry for the tenant', async () => {
                // Create member directly in repo for OTHER_TENANT (no gateway entry → 409)
                const otherMember = await memberRepository.create({
                    tenantId: OTHER_TENANT_ID,
                    name: 'Other Tenant Member',
                    cpf: '99988877766',
                    birthDate: '1990-01-01' as any,
                    phone: '11999999999',
                    email: 'other-sync@email.com',
                    planId,
                    paymentMethod: PaymentMethod.PIX
                });

                const otherToken = generateToken('ADMIN', OTHER_TENANT_ID);
                const response = await request(app)
                    .patch(`${BASE_URL}/${otherMember.id}/sync-gateway`)
                    .set('Authorization', `Bearer ${otherToken}`);

                expect(response.status).toBe(409);
                expect(response.body).toHaveProperty('error');
            });
        });
    });
});
