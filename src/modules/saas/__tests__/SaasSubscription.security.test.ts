import request from 'supertest';
import app from '../../../app.js';
import jwt from 'jsonwebtoken';

// Subscription Factory imports
import {
    setSubscriptionGateway,
    setSubscriptionRepository,
    resetSaasSubscriptionFactory
} from '../factories/SaasSubscriptionServiceFactory.js';

// Tenant Factory imports
import {
    setTenantRepository,
    resetTenantFactory
} from '../factories/TenantServiceFactory.js';

// Plan Factory imports
import {
    setSaasPlanRepository,
    resetSaasPlanFactory
} from '../factories/SaasPlanServiceFactory.js';

// Repository imports
import InMemorySaasSubscriptionRepository from '../repositories/in-memory/InMemorySaasSubscriptionRepositry.js';
import InMemorySaasPlanRepository from '../repositories/in-memory/InMemorySaasPlanRepository.js';
import InMemoryTenantRepository from '../repositories/in-memory/InMemoryTenantRepository.js';

// Interface imports
import {
    ISubscriptionGateway,
    CreateSubscriptionData,
    SubscriptionResponse
} from '../../../shared/integrations/interfaces/index.js';

// Model imports
import { SubscriptionStatus, SaasInterval } from '../models/index.js';

/**
 * Mock implementation of ISubscriptionGateway for security testing
 */
class MockSubscriptionGateway implements ISubscriptionGateway {
    async createSubscription(data: CreateSubscriptionData): Promise<SubscriptionResponse> {
        return {
            id: 'sub_mock_123',
            customerId: data.customerId,
            billingType: data.billingType,
            value: data.value,
            cycle: data.cycle,
            startDate: data.startDate,
            status: 'ACTIVE',
            description: data.description ?? null,
            externalReference: data.externalReference ?? null
        };
    }

    async getSubscription(id: string): Promise<SubscriptionResponse | null> {
        return {
            id,
            customerId: 'cus_mock_123',
            billingType: 'CREDIT_CARD',
            value: 199,
            cycle: 'MONTHLY',
            startDate: new Date().toISOString().split('T')[0]!,
            status: 'ACTIVE',
            description: null,
            externalReference: null
        };
    }

    async cancelSubscription(id: string): Promise<SubscriptionResponse> {
        return {
            id,
            customerId: 'cus_mock_123',
            billingType: 'CREDIT_CARD',
            value: 199,
            cycle: 'MONTHLY',
            startDate: new Date().toISOString().split('T')[0]!,
            status: 'CANCELLED',
            description: null,
            externalReference: null
        };
    }
}

describe('SaasSubscription Security Tests', () => {
    const BASE_URL = '/api/saas/subscriptions';
    let subscriptionRepository: InMemorySaasSubscriptionRepository;
    let planRepository: InMemorySaasPlanRepository;
    let tenantRepository: InMemoryTenantRepository;
    let mockSubscriptionGateway: MockSubscriptionGateway;

    const generateToken = (role: string, tenantId?: string) => {
        return jwt.sign(
            { id: 'test-user-id', email: 'test@test.com', role, tenantId },
            process.env.JWT_SECRET || 'test-secret',
            { expiresIn: '1h' }
        );
    };

    const validSubscription = {
        tenantId: 'tenant-1',
        planId: 'plan-basic',
        billingType: 'CREDIT_CARD'
    };

    beforeAll(() => {
        subscriptionRepository = new InMemorySaasSubscriptionRepository();
        planRepository = new InMemorySaasPlanRepository();
        tenantRepository = new InMemoryTenantRepository();
        mockSubscriptionGateway = new MockSubscriptionGateway();

        setSubscriptionRepository(subscriptionRepository);
        setSaasPlanRepository(planRepository);
        setTenantRepository(tenantRepository);
        setSubscriptionGateway(mockSubscriptionGateway);
    });

    afterAll(() => {
        resetSaasSubscriptionFactory();
        resetSaasPlanFactory();
        resetTenantFactory();
    });

    describe('Authentication', () => {
        it('should reject GET /api/saas/subscriptions without token (401)', async () => {
            const response = await request(app).get(BASE_URL);
            expect(response.status).toBe(401);
        });

        it('should reject POST /api/saas/subscriptions without token (401)', async () => {
            const response = await request(app)
                .post(BASE_URL)
                .send(validSubscription);
            expect(response.status).toBe(401);
        });

        it('should reject GET /api/saas/subscriptions/:id without token (401)', async () => {
            const response = await request(app).get(`${BASE_URL}/test-id`);
            expect(response.status).toBe(401);
        });

        it('should reject PUT /api/saas/subscriptions/:id without token (401)', async () => {
            const response = await request(app)
                .put(`${BASE_URL}/test-id`)
                .send({ status: 'ACTIVE' });
            expect(response.status).toBe(401);
        });

        it('should reject DELETE /api/saas/subscriptions/:id without token (401)', async () => {
            const response = await request(app).delete(`${BASE_URL}/test-id`);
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
        describe('GET /api/saas/subscriptions (Read All)', () => {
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

        describe('GET /api/saas/subscriptions/:id (Read One)', () => {
            it('should allow SUPER_ADMIN to access (200/404)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .get(`${BASE_URL}/non-existent-id`)
                    .set('Authorization', `Bearer ${token}`);
                // 404 is expected for non-existent ID, but auth passed
                expect([200, 404]).toContain(response.status);
            });

            it('should allow SUPPORT to access (200/404)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .get(`${BASE_URL}/non-existent-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect([200, 404]).toContain(response.status);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .get(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });

            it('should deny USER role (403)', async () => {
                const token = generateToken('USER');
                const response = await request(app)
                    .get(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });
        });

        describe('POST /api/saas/subscriptions (Create)', () => {
            it('should allow SUPER_ADMIN to create (201/400)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send(validSubscription);
                // May be 201 or 400 depending on validation, but auth passed
                expect([201, 400, 404]).toContain(response.status);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send(validSubscription);
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send(validSubscription);
                expect(response.status).toBe(403);
            });

            it('should deny USER role (403)', async () => {
                const token = generateToken('USER');
                const response = await request(app)
                    .post(BASE_URL)
                    .set('Authorization', `Bearer ${token}`)
                    .send(validSubscription);
                expect(response.status).toBe(403);
            });
        });

        describe('PUT /api/saas/subscriptions/:id (Update)', () => {
            it('should allow SUPER_ADMIN to update (200/400/404)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .put(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ status: 'ACTIVE' });
                expect([200, 400, 404]).toContain(response.status);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .put(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ status: 'ACTIVE' });
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .put(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ status: 'ACTIVE' });
                expect(response.status).toBe(403);
            });

            it('should deny USER role (403)', async () => {
                const token = generateToken('USER');
                const response = await request(app)
                    .put(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`)
                    .send({ status: 'ACTIVE' });
                expect(response.status).toBe(403);
            });
        });

        describe('DELETE /api/saas/subscriptions/:id (Cancel)', () => {
            it('should allow SUPER_ADMIN to cancel (200/404/409)', async () => {
                const token = generateToken('SUPER_ADMIN');
                const response = await request(app)
                    .delete(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect([200, 404, 409]).toContain(response.status);
            });

            it('should deny SUPPORT role (403)', async () => {
                const token = generateToken('SUPPORT');
                const response = await request(app)
                    .delete(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });

            it('should deny ADMIN role (403)', async () => {
                const token = generateToken('ADMIN');
                const response = await request(app)
                    .delete(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
                expect(response.status).toBe(403);
            });

            it('should deny USER role (403)', async () => {
                const token = generateToken('USER');
                const response = await request(app)
                    .delete(`${BASE_URL}/test-id`)
                    .set('Authorization', `Bearer ${token}`);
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

    describe('Tenant Isolation (Repository)', () => {
        let testSubscriptionId: string;
        const testTenantId = 'tenant-test-123';
        const differentTenantId = 'tenant-different-456';

        beforeEach(async () => {
            // Create test tenant
            await tenantRepository.create({
                cnpj: '12.345.678/0001-99',
                name: 'Test Tenant',
                email: 'test@tenant.com',
                phone: '123456789',
                slug: 'test-tenant'
            });

            // Create test plan
            await planRepository.create({
                name: 'Basic Plan',
                interval: SaasInterval.MONTHLY,
                priceCents: 19900,
                paymentMethods: ['CREDIT_CARD'],
                features: []
            });

            // Create test subscription
            const subscription = await subscriptionRepository.create({
                tenantId: testTenantId,
                planId: 'plan-basic',
                status: SubscriptionStatus.PENDING,
                startDate: new Date()
            });
            testSubscriptionId = subscription.id;
        });

        it('should prevent changing subscription tenantId', async () => {
            // Attempt to change tenantId should throw ForbiddenError
            await expect(
                subscriptionRepository.update(testSubscriptionId, {
                    tenantId: differentTenantId
                } as any)
            ).rejects.toThrow('Cannot change subscription tenant');
        });

        it('should allow updating other fields without changing tenantId', async () => {
            const updated = await subscriptionRepository.update(testSubscriptionId, {
                status: SubscriptionStatus.ACTIVE
            });

            expect(updated!.status).toBe(SubscriptionStatus.ACTIVE);
            expect(updated!.tenantId).toBe(testTenantId); // Unchanged
        });

        it('should return null when updating non-existent subscription', async () => {
            const result = await subscriptionRepository.update('non-existent-id', { status: SubscriptionStatus.ACTIVE });
            expect(result).toBeNull();
        });

        it('should return false when deleting non-existent subscription', async () => {
            const result = await subscriptionRepository.delete('non-existent-id');
            expect(result).toBe(false);
        });

        it('should successfully delete subscription with security logging', async () => {
            const result = await subscriptionRepository.delete(testSubscriptionId);
            expect(result).toBe(true);

            // Verify subscription was deleted
            const deleted = await subscriptionRepository.findById(testSubscriptionId);
            expect(deleted).toBeNull();
        });
    });
});
