import { Request, Response } from 'express';
import { paymentWebhookService } from '../services/webhooks/PaymentWebhookService';
import { ErrorHandler } from '../../../shared/errors';

class PaymentWebhookController {
  handleWebhook = async (req: Request, res: Response) => {
    try {
      const { event, payment } = req.body;

      if (!event || !payment) {
        return res.status(400).json({ error: 'Invalid webhook payload' });
      }

      await paymentWebhookService.handleWebhook({ event, payment });

      console.log(`[WEBHOOK] Payment webhook processed: ${event} for payment ${payment.id}`);

      return res.status(200).json({ received: true });
    } catch (err: any) {
      console.error('[WEBHOOK] Error processing payment webhook:', err);
      return ErrorHandler.handle(err, res);
    }
  };
}

export default PaymentWebhookController;
