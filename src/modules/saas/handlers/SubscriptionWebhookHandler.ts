import { IWebhookHandler } from '../../../shared/webhooks/interfaces/IWebhookHandler';
import { NormalizedWebhookPayload, WebhookProcessResult } from '../../../shared/integrations/interfaces';
import { SubscriptionStatus } from '../models';
import { getSubscriptionRepository } from '../factories/SaasSubscriptionServiceFactory';
import { getWebhookEventRepository } from '../factories/WebhookEventServiceFactory';

export class SubscriptionWebhookHandler implements IWebhookHandler {
  async handle(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    // Validar idempotência por Event ID
    const eventRepo = getWebhookEventRepository();

    try {
      const existingEvent = await eventRepo.findByGatewayEventId(payload.gatewayEventId);

      if (existingEvent) {
        console.log('[WEBHOOK] Event already processed - idempotency check', {
          gatewayEventId: payload.gatewayEventId,
          event: payload.event,
          processedAt: existingEvent.processedAt,
          tenantId: existingEvent.tenantId
        });

        return {
          processed: true,
          message: 'Evento já foi processado anteriormente',
          event: payload.event,
          ...(existingEvent.tenantId && { tenantId: existingEvent.tenantId })
        };
      }
    } catch (error) {
      console.error('[WEBHOOK] Error checking idempotency', error);
      // Continue processing - se falhar check, não bloquear
    }

    if (!payload.gatewaySubscriptionId) {
      return { processed: false, message: 'Webhook sem subscription associada', event: payload.event };
    }

    switch (payload.event) {
      case 'PAYMENT_RECEIVED':
      case 'PAYMENT_CONFIRMED':
        return this.handlePaymentReceived(payload);
      case 'PAYMENT_OVERDUE':
        return this.handlePaymentOverdue(payload);
      case 'PAYMENT_REFUNDED':
      case 'PAYMENT_CANCELLED':
        return this.handlePaymentCancelled(payload);
      default:
        return { processed: true, message: `Evento ${payload.event} recebido mas não requer ação`, event: payload.event };
    }
  }

  private async handlePaymentReceived(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    const repo = getSubscriptionRepository();
    const eventRepo = getWebhookEventRepository();

    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      console.warn('[SECURITY] Webhook received for unknown subscription', {
        gatewaySubscriptionId: payload.gatewaySubscriptionId,
        event: payload.event,
        timestamp: new Date().toISOString()
      });
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    // Idempotência por estado (mantida)
    if (subscription.status === SubscriptionStatus.ACTIVE) {
      console.log('[WEBHOOK] Subscription already active - skipping', {
        subscriptionId: subscription.id,
        tenantId: subscription.tenantId,
        event: payload.event
      });

      // Registrar evento mesmo se já processado
      await eventRepo.create({
        gatewayEventId: payload.gatewayEventId,
        event: payload.event,
        source: payload.source,
        tenantId: subscription.tenantId,
        subscriptionId: subscription.id,
        payload: payload.rawPayload as Record<string, unknown>
      }).catch(err => {
        // Ignorar erro de duplicação (race condition)
        if (err.message?.includes('already processed')) {
          console.log('[WEBHOOK] Event registration skipped - already exists');
        } else {
          console.error('[WEBHOOK] Error registering event', err);
        }
      });

      return {
        processed: true,
        message: 'Assinatura já está ativa',
        event: payload.event,
        tenantId: subscription.tenantId
      };
    }

    console.log('[SECURITY] Webhook activating subscription', {
      subscriptionId: subscription.id,
      tenantId: subscription.tenantId,
      gatewaySubscriptionId: payload.gatewaySubscriptionId,
      event: payload.event,
      timestamp: new Date().toISOString()
    });

    // Registrar evento + atualizar subscription (transacional)
    try {
      // Registrar evento primeiro (dedupe por UNIQUE constraint)
      await eventRepo.create({
        gatewayEventId: payload.gatewayEventId,
        event: payload.event,
        source: payload.source,
        tenantId: subscription.tenantId,
        subscriptionId: subscription.id,
        payload: payload.rawPayload as Record<string, unknown>
      });

      // Atualizar subscription
      await repo.update(subscription.id, { status: SubscriptionStatus.ACTIVE });

      return {
        processed: true,
        message: 'Assinatura ativada com sucesso',
        event: payload.event,
        tenantId: subscription.tenantId
      };
    } catch (error: any) {
      // Se evento duplicado (race condition)
      if (error.message?.includes('already processed')) {
        console.warn('[WEBHOOK] Race condition detected - event already processed', {
          gatewayEventId: payload.gatewayEventId,
          subscriptionId: subscription.id
        });

        return {
          processed: true,
          message: 'Evento já foi processado (race condition)',
          event: payload.event,
          tenantId: subscription.tenantId
        };
      }

      throw error;  // Re-throw outros erros
    }
  }

  private async handlePaymentOverdue(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    const repo = getSubscriptionRepository();
    const eventRepo = getWebhookEventRepository();

    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      console.warn('[SECURITY] Webhook received for unknown subscription', {
        gatewaySubscriptionId: payload.gatewaySubscriptionId,
        event: payload.event,
        timestamp: new Date().toISOString()
      });
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    console.log('[SECURITY] Webhook suspending subscription', {
      subscriptionId: subscription.id,
      tenantId: subscription.tenantId,
      gatewaySubscriptionId: payload.gatewaySubscriptionId,
      event: payload.event,
      timestamp: new Date().toISOString()
    });

    // Registrar evento + atualizar subscription
    try {
      await eventRepo.create({
        gatewayEventId: payload.gatewayEventId,
        event: payload.event,
        source: payload.source,
        tenantId: subscription.tenantId,
        subscriptionId: subscription.id,
        payload: payload.rawPayload as Record<string, unknown>
      });

      await repo.update(subscription.id, { status: SubscriptionStatus.SUSPENDED });

      return {
        processed: true,
        message: 'Assinatura suspensa por inadimplência',
        event: payload.event,
        tenantId: subscription.tenantId
      };
    } catch (error: any) {
      if (error.message?.includes('already processed')) {
        console.warn('[WEBHOOK] Race condition detected - event already processed', {
          gatewayEventId: payload.gatewayEventId,
          subscriptionId: subscription.id
        });

        return {
          processed: true,
          message: 'Evento já foi processado (race condition)',
          event: payload.event,
          tenantId: subscription.tenantId
        };
      }

      throw error;
    }
  }

  private async handlePaymentCancelled(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    const repo = getSubscriptionRepository();
    const eventRepo = getWebhookEventRepository();

    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      console.warn('[SECURITY] Webhook received for unknown subscription', {
        gatewaySubscriptionId: payload.gatewaySubscriptionId,
        event: payload.event,
        timestamp: new Date().toISOString()
      });
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    console.log('[SECURITY] Webhook cancelling subscription', {
      subscriptionId: subscription.id,
      tenantId: subscription.tenantId,
      gatewaySubscriptionId: payload.gatewaySubscriptionId,
      event: payload.event,
      timestamp: new Date().toISOString()
    });

    // Registrar evento + atualizar subscription
    try {
      await eventRepo.create({
        gatewayEventId: payload.gatewayEventId,
        event: payload.event,
        source: payload.source,
        tenantId: subscription.tenantId,
        subscriptionId: subscription.id,
        payload: payload.rawPayload as Record<string, unknown>
      });

      await repo.update(subscription.id, {
        status: SubscriptionStatus.CANCELLED,
        endDate: new Date()
      });

      return {
        processed: true,
        message: 'Assinatura cancelada',
        event: payload.event,
        tenantId: subscription.tenantId
      };
    } catch (error: any) {
      if (error.message?.includes('already processed')) {
        console.warn('[WEBHOOK] Race condition detected - event already processed', {
          gatewayEventId: payload.gatewayEventId,
          subscriptionId: subscription.id
        });

        return {
          processed: true,
          message: 'Evento já foi processado (race condition)',
          event: payload.event,
          tenantId: subscription.tenantId
        };
      }

      throw error;
    }
  }
}
