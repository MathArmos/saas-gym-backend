import { Request, Response } from "express";
import { WebhookOrchestrator } from "../../../shared/webhooks/WebhookOrchestrator";
import AsaasWebhookProcessor from "../../../shared/integrations/asaas/AsaasWebhookProcessor";
import { SubscriptionWebhookHandler } from "../handlers/SubscriptionWebhookHandler";
import { saasWebhookLogService } from "../../../shared/webhooks/services/SaasWebhookLogService";

class SaasWebhookController {
  private orchestrator: WebhookOrchestrator;

  constructor() {
    this.orchestrator = new WebhookOrchestrator(
      new AsaasWebhookProcessor(),
      new SubscriptionWebhookHandler(),
      saasWebhookLogService
    );
  }

  handleWebhook = async (req: Request, res: Response) => {
    try {
      const result = await this.orchestrator.process(req.body);

      // Security logging
      console.log(`[WEBHOOK] Asaas webhook processed`, {
        event: result.event,
        processed: result.processed,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });

      return res.status(200).json(result);
    } catch (err: any) {
      // Structured error logging
      console.error('[WEBHOOK] Error processing Asaas webhook:', {
        error: err.message,
        ip: req.ip,
        timestamp: new Date().toISOString()
      });
      return res.status(500).json({ error: 'Erro interno ao processar webhook' });
    }
  };
}

export default SaasWebhookController;