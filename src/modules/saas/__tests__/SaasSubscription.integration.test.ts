import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Tenant Factory imports
import {
    setCustomerGateway,
    setTenantRepository,
    resetTenantFactory
} from '../factories/TenantServiceFactory.js';

// Subscription Factory imports
import {
    setSubscriptionGateway,
    setSubscriptionRepository,
    resetSaasSubscriptionFactory
} from '../factories/SaasSubscriptionServiceFactory.js';

// Plan Factory imports
import {
    setSaasPlanRepository,
    resetSaasPlanFactory
} from '../factories/SaasPlanServiceFactory.js';

// Repository imports
import InMemoryTenantRepository from '../repositories/in-memory/InMemoryTenantRepository.js';
import InMemorySaasSubscriptionRepository from '../repositories/in-memory/InMemorySaasSubscriptionRepositry.js';
import InMemorySaasPlanRepository from '../repositories/in-memory/InMemorySaasPlanRepository.js';

// Interface imports
import {
    ICustomerGateway,
    CreateCustomerData,
    UpdateCustomerData,
    CustomerResponse,
    ISubscriptionGateway,
    CreateSubscriptionData,
    SubscriptionResponse
} from '../../../shared/integrations/interfaces/index.js';

/**
 * Mock implementation of ICustomerGateway for testing
 * Simulates the behavior of the Asaas customer gateway
 */
class MockCustomerGateway implements ICustomerGateway {
    private customers: Map<string, CustomerResponse> = new Map();
    private idCounter = 1;

    async createCustomer(data: CreateCustomerData): Promise<CustomerResponse> {
        const id = `cus_mock_${this.idCounter++}`;
        const customer: CustomerResponse = {
            id,
            name: data.name,
            document: data.document,
            email: data.email ?? null,
            phone: data.phone ?? null,
            mobilePhone: data.mobilePhone ?? null,
            externalReference: data.externalReference ?? null
        };
        this.customers.set(id, customer);
        return customer;
    }

    async getCustomer(customerId: string): Promise<CustomerResponse | null> {
        return this.customers.get(customerId) ?? null;
    }

    async updateCustomer(customerId: string, data: UpdateCustomerData): Promise<CustomerResponse> {
        const customer = this.customers.get(customerId);
        if (!customer) {
            throw new Error('Customer not found');
        }
        const updated: CustomerResponse = {
            ...customer,
            name: data.name ?? customer.name,
            email: data.email ?? customer.email,
            phone: data.phone ?? customer.phone
        };
        this.customers.set(customerId, updated);
        return updated;
    }

    async deleteCustomer(customerId: string): Promise<{ deleted: boolean }> {
        const existed = this.customers.has(customerId);
        this.customers.delete(customerId);
        return { deleted: existed };
    }

    reset(): void {
        this.customers.clear();
        this.idCounter = 1;
    }
}

/**
 * Mock implementation of ISubscriptionGateway for testing
 * Simulates the behavior of the Asaas subscription gateway
 */
class MockSubscriptionGateway implements ISubscriptionGateway {
    private subscriptions: Map<string, SubscriptionResponse> = new Map();
    private idCounter = 1;

    async createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse> {
        const id = `sub_mock_${this.idCounter++}`;
        const subscription: SubscriptionResponse = {
            id,
            customerId: data.customerId,
            billingType: data.billingType,
            value: data.value,
            cycle: data.cycle,
            startDate: data.startDate,
            status: 'ACTIVE',
            description: data.description ?? null,
            externalReference: data.externalReference ?? null,
            createdAt: new Date()
        };
        this.subscriptions.set(id, subscription);
        return subscription;
    }

    async getSubscription(subscriptionId: string): Promise<SubscriptionResponse | null> {
        return this.subscriptions.get(subscriptionId) ?? null;
    }

    async cancelSubscription(subscriptionId: string): Promise<SubscriptionResponse> {
        const subscription = this.subscriptions.get(subscriptionId);
        if (!subscription) {
            throw new Error('Subscription not found');
        }
        const cancelled: SubscriptionResponse = {
            ...subscription,
            status: 'INACTIVE'
        };
        this.subscriptions.set(subscriptionId, cancelled);
        return cancelled;
    }

    reset(): void {
        this.subscriptions.clear();
        this.idCounter = 1;
    }
}

describe('SaasSubscription Integration Tests', () => {
    const SUBSCRIPTIONS_URL = '/api/saas/subscriptions';
    const TENANTS_URL = '/api/saas/tenants';
    const PLANS_URL = '/api/saas/plans';

    // Generate SUPER_ADMIN token for authenticated requests
    const generateToken = (role: string = 'SUPER_ADMIN') => {
        return jwt.sign(
            { sub: 'test-admin-id', email: 'admin@test.com', role },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const superAdminToken = generateToken('SUPER_ADMIN');

    // Shared instances for all tests
    let tenantRepository: InMemoryTenantRepository;
    let subscriptionRepository: InMemorySaasSubscriptionRepository;
    let planRepository: InMemorySaasPlanRepository;
    let mockCustomerGateway: MockCustomerGateway;
    let mockSubscriptionGateway: MockSubscriptionGateway;

    // IDs for test entities
    let createdTenantId: string;
    let createdPlanId: string;
    let createdSubscriptionId: string;

    const validTenant = {
        cnpj: '99988877766655',
        name: 'Academia Subscription Test',
        email: 'subscription@test.com',
        phone: '11999999999',
        slug: 'academia-subscription-test'
    };

    const validPlan = {
        name: 'Plano Subscription Test',
        interval: 'MONTHLY',
        priceCents: 9900,
        paymentMethods: ['PIX', 'BOLETO']
    };

    beforeAll(async () => {
        // Create shared repository instances
        tenantRepository = new InMemoryTenantRepository();
        subscriptionRepository = new InMemorySaasSubscriptionRepository();
        planRepository = new InMemorySaasPlanRepository();

        // Create mock gateway instances
        mockCustomerGateway = new MockCustomerGateway();
        mockSubscriptionGateway = new MockSubscriptionGateway();

        // Inject shared repositories into factories
        setTenantRepository(tenantRepository);
        setSubscriptionRepository(subscriptionRepository);
        setSaasPlanRepository(planRepository);

        // Inject mock gateways
        setCustomerGateway(mockCustomerGateway);
        setSubscriptionGateway(mockSubscriptionGateway);

        // Create prerequisite entities: Tenant and Plan
        const tenantResponse = await request(app)
            .post(TENANTS_URL)
            .set('Authorization', `Bearer ${superAdminToken}`)
            .send(validTenant);

        if (tenantResponse.status !== 201) {
            throw new Error(`Failed to create tenant: ${JSON.stringify(tenantResponse.body)}`);
        }
        createdTenantId = tenantResponse.body.id;

        const planResponse = await request(app)
            .post(PLANS_URL)
            .set('Authorization', `Bearer ${superAdminToken}`)
            .send(validPlan);

        if (planResponse.status !== 201) {
            throw new Error(`Failed to create plan: ${JSON.stringify(planResponse.body)}`);
        }
        createdPlanId = planResponse.body.id;
    });

    afterAll(() => {
        // Reset all factories to avoid state leaking to other test suites
        resetSaasSubscriptionFactory();
        resetTenantFactory();
        resetSaasPlanFactory();
    });

    describe('POST /api/saas/subscriptions', () => {
        it('should create a new subscription with valid data', async () => {
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: createdTenantId,
                    planId: createdPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
            expect(response.body.tenantId).toBe(createdTenantId);
            expect(response.body.planId).toBe(createdPlanId);
            // When gateway creation succeeds, subscription should be ACTIVE
            expect(response.body.status).toBe('ACTIVE');
            expect(response.body).toHaveProperty('gatewaySubscriptionId');
            expect(response.body.gatewaySubscriptionId).toMatch(/^sub_mock_/);

            createdSubscriptionId = response.body.id;
        });

        it('should return 409 when creating duplicate subscription for same tenant and plan', async () => {
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: createdTenantId,
                    planId: createdPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('assinatura');
        });

        it('should return 404 when tenant does not exist', async () => {
            const nonExistentTenantId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: nonExistentTenantId,
                    planId: createdPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Tenant');
        });

        it('should return 404 when plan does not exist', async () => {
            // Create a dedicated tenant for this test
            const dedicatedTenantResponse = await request(app)
                .post(TENANTS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    cnpj: '11122233344455',
                    name: 'Academia Plan Test',
                    email: 'plantest@test.com',
                    phone: '11888888888',
                    slug: 'academia-plan-test'
                });

            const nonExistentPlanId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: dedicatedTenantResponse.body.id,
                    planId: nonExistentPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('Plano');
        });

        it('should return 400 when required fields are missing', async () => {
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ tenantId: createdTenantId });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when billingType is invalid', async () => {
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: createdTenantId,
                    planId: createdPlanId,
                    billingType: 'INVALID'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when tenantId has invalid UUID format', async () => {
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: 'invalid-uuid',
                    planId: createdPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('GET /api/saas/subscriptions', () => {
        it('should return list of subscriptions', async () => {
            const response = await request(app)
                .get(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
            expect(response.body[0]).toHaveProperty('id');
            expect(response.body[0]).toHaveProperty('tenantId');
            expect(response.body[0]).toHaveProperty('planId');
            expect(response.body[0]).toHaveProperty('status');
        });
    });

    describe('GET /api/saas/subscriptions/:id', () => {
        it('should return subscription by ID', async () => {
            const response = await request(app)
                .get(`${SUBSCRIPTIONS_URL}/${createdSubscriptionId}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.id).toBe(createdSubscriptionId);
            expect(response.body.tenantId).toBe(createdTenantId);
            expect(response.body.planId).toBe(createdPlanId);
            expect(response.body).toHaveProperty('gatewaySubscriptionId');
        });

        it('should return 404 when subscription not found', async () => {
            const nonExistentId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .get(`${SUBSCRIPTIONS_URL}/${nonExistentId}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('PUT /api/saas/subscriptions/:id', () => {
        it('should sync subscription status with gateway', async () => {
            const response = await request(app)
                .put(`${SUBSCRIPTIONS_URL}/${createdSubscriptionId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({});

            expect(response.status).toBe(200);
            expect(response.body).toHaveProperty('status');
        });

        it('should return 404 when updating non-existent subscription', async () => {
            const nonExistentId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .put(`${SUBSCRIPTIONS_URL}/${nonExistentId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({});

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when updating with invalid status', async () => {
            const response = await request(app)
                .put(`${SUBSCRIPTIONS_URL}/${createdSubscriptionId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ status: 'INVALID_STATUS' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });

        it('should return 400 when updating with unknown fields', async () => {
            const response = await request(app)
                .put(`${SUBSCRIPTIONS_URL}/${createdSubscriptionId}`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ unknownField: 'value' });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('DELETE /api/saas/subscriptions/:id (cancel)', () => {
        let subscriptionToCancel: string;

        beforeAll(async () => {
            // Create dedicated tenant for cancel tests
            const dedicatedTenantResponse = await request(app)
                .post(TENANTS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    cnpj: '55566677788899',
                    name: 'Academia Cancel Test',
                    email: 'cancel@test.com',
                    phone: '11777777777',
                    slug: 'academia-cancel-test'
                });

            // Create subscription specifically for cancellation
            const subscriptionResponse = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: dedicatedTenantResponse.body.id,
                    planId: createdPlanId,
                    billingType: 'BOLETO'
                });

            subscriptionToCancel = subscriptionResponse.body.id;
        });

        it('should cancel subscription successfully', async () => {
            const response = await request(app)
                .delete(`${SUBSCRIPTIONS_URL}/${subscriptionToCancel}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(200);
            expect(response.body.status).toBe('CANCELLED');
            expect(response.body).toHaveProperty('endDate');
        });

        it('should return 409 when cancelling already cancelled subscription', async () => {
            const response = await request(app)
                .delete(`${SUBSCRIPTIONS_URL}/${subscriptionToCancel}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(409);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('cancelada');
        });

        it('should return 404 when cancelling non-existent subscription', async () => {
            const nonExistentId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app)
                .delete(`${SUBSCRIPTIONS_URL}/${nonExistentId}`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            expect(response.status).toBe(404);
            expect(response.body).toHaveProperty('error');
        });
    });

    describe('Subscription with archived plan', () => {
        it('should return 400 when creating subscription with archived plan', async () => {
            // Create and archive a plan
            const planResponse = await request(app)
                .post(PLANS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    name: 'Plano to Archive',
                    interval: 'QUARTERLY',
                    priceCents: 29900,
                    paymentMethods: ['PIX']
                });

            const archivedPlanId = planResponse.body.id;

            await request(app)
                .patch(`${PLANS_URL}/${archivedPlanId}/archive`)
                .set('Authorization', `Bearer ${superAdminToken}`);

            // Create a dedicated tenant for this test
            const dedicatedTenantResponse = await request(app)
                .post(TENANTS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    cnpj: '66677788899900',
                    name: 'Academia Archived Plan Test',
                    email: 'archived@test.com',
                    phone: '11666666666',
                    slug: 'academia-archived-test'
                });

            // Attempt to create subscription with archived plan
            const response = await request(app)
                .post(SUBSCRIPTIONS_URL)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantId: dedicatedTenantResponse.body.id,
                    planId: archivedPlanId,
                    billingType: 'PIX'
                });

            expect(response.status).toBe(400);
            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('ativo');
        });
    });
});
