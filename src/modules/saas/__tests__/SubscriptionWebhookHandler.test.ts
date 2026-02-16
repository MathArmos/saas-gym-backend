import { SubscriptionWebhookHandler } from '../handlers/SubscriptionWebhookHandler.js';
import { NormalizedWebhookPayload } from '../../../shared/integrations/interfaces/index.js';
import { SubscriptionStatus } from '../models/index.js';
import {
    setSubscriptionRepository,
    resetSaasSubscriptionFactory
} from '../factories/SaasSubscriptionServiceFactory.js';
import {
    setWebhookEventRepository,
    resetWebhookEventFactory
} from '../factories/WebhookEventServiceFactory.js';
import InMemorySaasSubscriptionRepository from '../repositories/in-memory/InMemorySaasSubscriptionRepositry.js';
import InMemoryWebhookEventRepository from '../repositories/in-memory/InMemoryWebhookEventRepository.js';

describe('SubscriptionWebhookHandler - Tenant Isolation', () => {
    let handler: SubscriptionWebhookHandler;
    let repository: InMemorySaasSubscriptionRepository;
    let eventRepo: InMemoryWebhookEventRepository;

    beforeAll(() => {
        repository = new InMemorySaasSubscriptionRepository();
        eventRepo = new InMemoryWebhookEventRepository();
        setSubscriptionRepository(repository);
        setWebhookEventRepository(eventRepo);
        handler = new SubscriptionWebhookHandler();
    });

    afterAll(() => {
        resetSaasSubscriptionFactory();
        resetWebhookEventFactory();
    });

    beforeEach(async () => {
        // Clear repository data before each test
        (repository as any).subscriptions = [];
        (eventRepo as any).events = [];
    });

    describe('handlePaymentReceived', () => {
        it('should activate subscription for correct tenant with security logging', async () => {
            const tenantId = 'tenant-abc';
            const gatewaySubscriptionId = 'asaas-sub-456';

            // Create subscription
            const subscription = await repository.create({
                tenantId,
                planId: 'plan-basic',
                status: SubscriptionStatus.PENDING,
                startDate: new Date(),
                gatewaySubscriptionId
            });

            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_RECEIVED',
                gatewayEventId: 'evt_test_001',
                source: 'asaas',
                gatewaySubscriptionId,
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: new Date(),
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(true);
            expect(result.message).toContain('ativada com sucesso');
            expect(result.tenantId).toBe(tenantId);

            // Verify subscription was updated
            const updated = await repository.findById(subscription.id);
            expect(updated?.status).toBe(SubscriptionStatus.ACTIVE);
        });

        it('should be idempotent - skip if already active', async () => {
            const tenantId = 'tenant-abc';
            const gatewaySubscriptionId = 'asaas-sub-456';

            // Create ACTIVE subscription
            await repository.create({
                tenantId,
                planId: 'plan-basic',
                status: SubscriptionStatus.ACTIVE,
                startDate: new Date(),
                gatewaySubscriptionId
            });

            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_RECEIVED',
                gatewayEventId: 'evt_test_001',
                source: 'asaas',
                gatewaySubscriptionId,
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: new Date(),
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(true);
            expect(result.message).toContain('já está ativa');
            expect(result.tenantId).toBe(tenantId);
        });

        it('should return false if subscription not found with security warning', async () => {
            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_RECEIVED',
                gatewayEventId: 'evt_test_002',
                source: 'asaas',
                gatewaySubscriptionId: 'non-existent-sub',
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: new Date(),
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(false);
            expect(result.message).toContain('não encontrada');
        });

        it('should return false if webhook does not have gatewaySubscriptionId', async () => {
            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_RECEIVED',
                gatewayEventId: 'evt_test_003',
                source: 'asaas',
                gatewaySubscriptionId: null,
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: new Date(),
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(false);
            expect(result.message).toContain('sem subscription associada');
        });
    });

    describe('handlePaymentOverdue', () => {
        it('should suspend subscription with security logging', async () => {
            const tenantId = 'tenant-xyz';
            const gatewaySubscriptionId = 'asaas-sub-789';

            // Create ACTIVE subscription
            const subscription = await repository.create({
                tenantId,
                planId: 'plan-basic',
                status: SubscriptionStatus.ACTIVE,
                startDate: new Date(),
                gatewaySubscriptionId
            });

            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_OVERDUE',
                gatewayEventId: 'evt_test_004',
                source: 'asaas',
                gatewaySubscriptionId,
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: null,
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(true);
            expect(result.message).toContain('suspensa');
            expect(result.tenantId).toBe(tenantId);

            // Verify subscription was suspended
            const updated = await repository.findById(subscription.id);
            expect(updated?.status).toBe(SubscriptionStatus.SUSPENDED);
        });

        it('should return false if subscription not found', async () => {
            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_OVERDUE',
                gatewayEventId: 'evt_test_005',
                source: 'asaas',
                gatewaySubscriptionId: 'non-existent-sub',
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: null,
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(false);
            expect(result.message).toContain('não encontrada');
        });
    });

    describe('handlePaymentCancelled', () => {
        it('should cancel subscription with security logging', async () => {
            const tenantId = 'tenant-def';
            const gatewaySubscriptionId = 'asaas-sub-999';

            // Create ACTIVE subscription
            const subscription = await repository.create({
                tenantId,
                planId: 'plan-basic',
                status: SubscriptionStatus.ACTIVE,
                startDate: new Date(),
                gatewaySubscriptionId
            });

            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_CANCELLED',
                gatewayEventId: 'evt_test_006',
                source: 'asaas',
                gatewaySubscriptionId,
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: null,
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(true);
            expect(result.message).toContain('cancelada');
            expect(result.tenantId).toBe(tenantId);

            // Verify subscription was cancelled
            const updated = await repository.findById(subscription.id);
            expect(updated?.status).toBe(SubscriptionStatus.CANCELLED);
            expect(updated?.endDate).toBeDefined();
        });

        it('should return false if subscription not found', async () => {
            const payload: NormalizedWebhookPayload = {
                event: 'PAYMENT_REFUNDED',
                gatewayEventId: 'evt_test_007',
                source: 'asaas',
                gatewaySubscriptionId: 'non-existent-sub',
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: null,
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(false);
            expect(result.message).toContain('não encontrada');
        });
    });

    describe('Unknown Events', () => {
        it('should acknowledge unknown events without processing', async () => {
            const payload: NormalizedWebhookPayload = {
                event: 'UNKNOWN',
                gatewayEventId: 'evt_test_008',
                source: 'asaas',
                gatewaySubscriptionId: 'asaas-sub-123',
                gatewayCustomerId: 'cus-123',
                gatewayPaymentId: 'pay-123',
                value: 19900,
                paidAt: null,
                rawPayload: {}
            };

            const result = await handler.handle(payload);

            expect(result.processed).toBe(true);
            expect(result.message).toContain('não requer ação');
        });
    });
});
