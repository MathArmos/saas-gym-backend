import { IWebhookHandler } from '../../../shared/webhooks/interfaces/IWebhookHandler';
import { NormalizedWebhookPayload, WebhookProcessResult } from '../../../shared/integrations/interfaces';
import prisma from '../../../database/prisma';
import { PaymentStatus } from '../models/enums';

export class PaymentWebhookHandler implements IWebhookHandler {
  async handle(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
    if (!payload.gatewayPaymentId) {
      return { processed: false, message: 'Webhook sem payment associado', event: payload.event };
    }

    // Busca o payment para obter o tenantId
    const payment = await prisma.payment.findFirst({
      where: { gatewayPaymentId: payload.gatewayPaymentId },
      select: { tenantId: true }
    });

    if (!payment) {
      return { processed: false, message: 'Payment não encontrado', event: payload.event };
    }

    switch (payload.event) {
      case 'PAYMENT_RECEIVED':
      case 'PAYMENT_CONFIRMED':
        await this.handlePaymentReceived(payload);
        return { processed: true, message: 'Pagamento confirmado', event: payload.event, tenantId: payment.tenantId };
      case 'PAYMENT_OVERDUE':
        await this.handlePaymentOverdue(payload);
        return { processed: true, message: 'Pagamento marcado como vencido', event: payload.event, tenantId: payment.tenantId };
      case 'PAYMENT_REFUNDED':
        await this.handlePaymentRefunded(payload);
        return { processed: true, message: 'Pagamento reembolsado', event: payload.event, tenantId: payment.tenantId };
      default:
        return { processed: true, message: `Evento ${payload.event} recebido mas não requer ação`, event: payload.event, tenantId: payment.tenantId };
    }
  }

  private async handlePaymentReceived(payload: NormalizedWebhookPayload): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payload.gatewayPaymentId! },
      data: {
        status: PaymentStatus.CONFIRMED,
        paymentDate: payload.paidAt || new Date()
      }
    });
  }

  private async handlePaymentOverdue(payload: NormalizedWebhookPayload): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payload.gatewayPaymentId! },
      data: { status: PaymentStatus.OVERDUE }
    });
  }

  private async handlePaymentRefunded(payload: NormalizedWebhookPayload): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payload.gatewayPaymentId! },
      data: { status: PaymentStatus.REFUNDED }
    });
  }
}
