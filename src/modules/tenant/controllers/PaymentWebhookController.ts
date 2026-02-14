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

      // Security logging
      console.log(`[WEBHOOK] Payment webhook processed`, {
        event: result.event,
        processed: result.processed,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });

      return res.status(200).json(result);
    } catch (err: any) {
      // Structured error logging
      console.error('[WEBHOOK] Error processing payment webhook:', {
        error: err instanceof Error ? err.message : err,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });
      return ErrorHandler.handle(err, res);
    }
  };
}

export default PaymentWebhookController;
