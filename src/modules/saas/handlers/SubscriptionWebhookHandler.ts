import { IWebhookHandler } from '../../../shared/webhooks/interfaces/IWebhookHandler';
import { NormalizedWebhookPayload, WebhookProcessResult } from '../../../shared/integrations/interfaces';
import { SubscriptionStatus } from '../models';
import { getSubscriptionRepository } from '../factories/SaasSubscriptionServiceFactory';

export class SubscriptionWebhookHandler implements IWebhookHandler {
  async handle(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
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
    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    if (subscription.status === SubscriptionStatus.ACTIVE) {
      return { processed: true, message: 'Assinatura já está ativa', event: payload.event };
    }

    await repo.update(subscription.id, { status: SubscriptionStatus.ACTIVE });
    return { processed: true, message: 'Assinatura ativada com sucesso', event: payload.event };
  }

  private async handlePaymentOverdue(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    const repo = getSubscriptionRepository();
    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    await repo.update(subscription.id, { status: SubscriptionStatus.SUSPENDED });
    return { processed: true, message: 'Assinatura suspensa por inadimplência', event: payload.event };
  }

  private async handlePaymentCancelled(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    const repo = getSubscriptionRepository();
    const subscription = await repo.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

    if (!subscription) {
      return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
    }

    await repo.update(subscription.id, {
      status: SubscriptionStatus.CANCELLED,
      endDate: new Date()
    });
    return { processed: true, message: 'Assinatura cancelada', event: payload.event };
  }
}
