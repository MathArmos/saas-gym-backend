import { IWebhookProcessor, WebhookProcessResult } from '../integrations/interfaces';
import { IWebhookHandler } from './interfaces/IWebhookHandler';

interface LogService {
  create(event: string, payload: any, processed: boolean, error?: string, tenantId?: string): Promise<any>;
}

export class WebhookOrchestrator {
  constructor(
    private readonly processor: IWebhookProcessor,
    private readonly handler: IWebhookHandler,
    private readonly logService: LogService
  ) {}

  async process(rawPayload: unknown): Promise<WebhookProcessResult> {
    let result: WebhookProcessResult;

    try {
      if (!this.processor.validatePayload(rawPayload)) {
        result = { processed: false, message: 'Payload inválido', event: 'UNKNOWN' };
        await this.logService.create('UNKNOWN', rawPayload, false, 'Payload inválido');
        return result;
      }

      const normalized = this.processor.normalizePayload(rawPayload);
      result = await this.handler.handle(normalized);

      await this.logService.create(
        result.event,
        rawPayload,
        result.processed,
        result.processed ? undefined : result.message,
        result.tenantId
      );

      return result;
    } catch (error: any) {
      result = { processed: false, message: error.message, event: 'UNKNOWN' };
      await this.logService.create('ERROR', rawPayload, false, error.message);
      return result;
    }
  }
}
