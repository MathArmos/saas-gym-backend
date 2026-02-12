import prisma from '../../../../database/prisma';
import { PaymentStatus } from '../../models/enums';

interface WebhookPaymentData {
  id: string;
  status: string;
  value: number;
  netValue?: number;
  confirmedDate?: string;
}

interface WebhookEvent {
  event: string;
  payment: WebhookPaymentData;
}

export class PaymentWebhookService {
  async handleWebhook(data: WebhookEvent): Promise<void> {
    const { event, payment } = data;

    switch (event) {
      case 'PAYMENT_RECEIVED':
      case 'PAYMENT_CONFIRMED':
        await this.handlePaymentReceived(payment);
        break;
      case 'PAYMENT_OVERDUE':
        await this.handlePaymentOverdue(payment);
        break;
      case 'PAYMENT_REFUNDED':
        await this.handlePaymentRefunded(payment);
        break;
      default:
        console.log(`Webhook event not handled: ${event}`);
    }
  }

  private async handlePaymentReceived(payment: WebhookPaymentData): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payment.id },
      data: {
        status: PaymentStatus.CONFIRMED,
        paymentDate: payment.confirmedDate ? new Date(payment.confirmedDate) : new Date()
      }
    });
  }

  private async handlePaymentOverdue(payment: WebhookPaymentData): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payment.id },
      data: { status: PaymentStatus.OVERDUE }
    });
  }

  private async handlePaymentRefunded(payment: WebhookPaymentData): Promise<void> {
    await prisma.payment.updateMany({
      where: { gatewayPaymentId: payment.id },
      data: { status: PaymentStatus.REFUNDED }
    });
  }
}

export const paymentWebhookService = new PaymentWebhookService();
