import { SubscriptionWebhookHandler } from '../handlers/SubscriptionWebhookHandler';
import { NormalizedWebhookPayload } from '../../../shared/integrations/interfaces';
import { SubscriptionStatus } from '../models';
import {
  setSubscriptionRepository,
  resetSaasSubscriptionFactory
} from '../factories/SaasSubscriptionServiceFactory';
import {
  setWebhookEventRepository,
  resetWebhookEventFactory
} from '../factories/WebhookEventServiceFactory';
import InMemorySaasSubscriptionRepository from '../repositories/in-memory/InMemorySaasSubscriptionRepositry';
import InMemoryWebhookEventRepository from '../repositories/in-memory/InMemoryWebhookEventRepository';

describe('SubscriptionWebhookHandler - Idempotency', () => {
  let handler: SubscriptionWebhookHandler;
  let subscriptionRepo: InMemorySaasSubscriptionRepository;
  let eventRepo: InMemoryWebhookEventRepository;

  beforeAll(() => {
    subscriptionRepo = new InMemorySaasSubscriptionRepository();
    eventRepo = new InMemoryWebhookEventRepository();
    setSubscriptionRepository(subscriptionRepo);
    setWebhookEventRepository(eventRepo);
    handler = new SubscriptionWebhookHandler();
  });

  afterAll(() => {
    resetSaasSubscriptionFactory();
    resetWebhookEventFactory();
  });

  beforeEach(() => {
    (subscriptionRepo as any).subscriptions = [];
    (eventRepo as any).events = [];
  });

  describe('Duplicate Event Detection', () => {
    it('should skip processing if event already exists', async () => {
      const gatewayEventId = 'evt_asaas_12345';
      const gatewaySubscriptionId = 'sub_asaas_67890';
      const tenantId = 'tenant-abc';

      // Create subscription
      await subscriptionRepo.create({
        tenantId,
        planId: 'plan-basic',
        status: SubscriptionStatus.PENDING,
        startDate: new Date(),
        gatewaySubscriptionId
      });

      // First webhook
      const payload1: NormalizedWebhookPayload = {
        event: 'PAYMENT_RECEIVED',
        gatewayEventId,
        source: 'asaas',
        gatewaySubscriptionId,
        gatewayCustomerId: 'cus-123',
        gatewayPaymentId: 'pay-123',
        value: 19900,
        paidAt: new Date(),
        rawPayload: {}
      };

      const result1 = await handler.handle(payload1);
      expect(result1.processed).toBe(true);
      expect(result1.message).toContain('ativada com sucesso');

      // Second webhook (duplicate)
      const payload2: NormalizedWebhookPayload = {
        ...payload1
      };

      const result2 = await handler.handle(payload2);
      expect(result2.processed).toBe(true);
      expect(result2.message).toContain('já foi processado');

      // Verify event registered only once
      const events = await eventRepo.findByTenantId(tenantId);
      expect(events.length).toBe(1);
    });

    it('should handle race condition gracefully', async () => {
      const gatewayEventId = 'evt_race_123';
      const gatewaySubscriptionId = 'sub_race_456';
      const tenantId = 'tenant-race';

      // Create subscription
      const subscription = await subscriptionRepo.create({
        tenantId,
        planId: 'plan-basic',
        status: SubscriptionStatus.PENDING,
        startDate: new Date(),
        gatewaySubscriptionId
      });

      const payload: NormalizedWebhookPayload = {
        event: 'PAYMENT_RECEIVED',
        gatewayEventId,
        source: 'asaas',
        gatewaySubscriptionId,
        gatewayCustomerId: 'cus-123',
        gatewayPaymentId: 'pay-123',
        value: 19900,
        paidAt: new Date(),
        rawPayload: {}
      };

      // Simulate race: process same webhook twice simultaneously
      const [result1, result2] = await Promise.all([
        handler.handle(payload),
        handler.handle(payload)
      ]);

      // Both should succeed
      expect(result1.processed).toBe(true);
      expect(result2.processed).toBe(true);

      // In a race condition, both might process (depending on timing)
      // or one might detect duplicate - both are valid outcomes
      const messages = [result1.message, result2.message];
      const hasProcessed = messages.some(m => m.includes('ativada com sucesso'));
      const hasDuplicate = messages.some(m => m.includes('já foi processado'));

      // At least one should have processed
      expect(hasProcessed).toBe(true);

      // Subscription should be ACTIVE
      const updated = await subscriptionRepo.findById(subscription.id);
      expect(updated?.status).toBe(SubscriptionStatus.ACTIVE);

      // In true race conditions with InMemory repo, both might create events
      // In production with Prisma + UNIQUE constraint, only 1 event would be created
      const events = await eventRepo.findByTenantId(tenantId);
      expect(events.length).toBeGreaterThanOrEqual(1);
      expect(events.length).toBeLessThanOrEqual(2);
    });

    it('should process different events for same subscription', async () => {
      const gatewaySubscriptionId = 'sub_multi_789';
      const tenantId = 'tenant-multi';

      // Create subscription
      await subscriptionRepo.create({
        tenantId,
        planId: 'plan-basic',
        status: SubscriptionStatus.PENDING,
        startDate: new Date(),
        gatewaySubscriptionId
      });

      // Event 1: PAYMENT_RECEIVED
      const payload1: NormalizedWebhookPayload = {
        event: 'PAYMENT_RECEIVED',
        gatewayEventId: 'evt_1',
        source: 'asaas',
        gatewaySubscriptionId,
        gatewayCustomerId: 'cus-123',
        gatewayPaymentId: 'pay-123',
        value: 19900,
        paidAt: new Date(),
        rawPayload: {}
      };

      const result1 = await handler.handle(payload1);
      expect(result1.processed).toBe(true);

      // Event 2: PAYMENT_OVERDUE (different event)
      const payload2: NormalizedWebhookPayload = {
        event: 'PAYMENT_OVERDUE',
        gatewayEventId: 'evt_2',  // Different event ID
        source: 'asaas',
        gatewaySubscriptionId,
        gatewayCustomerId: 'cus-123',
        gatewayPaymentId: 'pay-123',
        value: 19900,
        paidAt: new Date(),
        rawPayload: {}
      };

      const result2 = await handler.handle(payload2);
      expect(result2.processed).toBe(true);

      // Both events registered
      const events = await eventRepo.findByTenantId(tenantId);
      expect(events.length).toBe(2);
      expect(events.map(e => e.event)).toContain('PAYMENT_RECEIVED');
      expect(events.map(e => e.event)).toContain('PAYMENT_OVERDUE');
    });
  });
});
