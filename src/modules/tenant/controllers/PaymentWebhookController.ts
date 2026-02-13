import { Request, Response } from 'express';
import { WebhookOrchestrator } from '../../../shared/webhooks/WebhookOrchestrator';
import AsaasWebhookProcessor from '../../../shared/integrations/asaas/AsaasWebhookProcessor';
import { PaymentWebhookHandler } from '../handlers/PaymentWebhookHandler';
import { tenantWebhookLogService } from '../../../shared/webhooks/services/TenantWebhookLogService';
import { ErrorHandler } from '../../../shared/errors';

class PaymentWebhookController {
  private orchestrator: WebhookOrchestrator;

  constructor() {
    this.orchestrator = new WebhookOrchestrator(
      new AsaasWebhookProcessor(),
      new PaymentWebhookHandler(),
      tenantWebhookLogService
    );
  }

  handleWebhook = async (req: Request, res: Response) => {
    try {
      const result = await this.orchestrator.process(req.body);
      console.log(`[WEBHOOK] Payment webhook processed: ${result.event}`);
      return res.status(200).json(result);
    } catch (err: any) {
      console.error('[WEBHOOK] Error processing payment webhook:', err);
      return ErrorHandler.handle(err, res);
    }
  };
}

export default PaymentWebhookController;
