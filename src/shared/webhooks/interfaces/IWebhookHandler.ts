import { NormalizedWebhookPayload, WebhookProcessResult } from '../../integrations/interfaces';

export interface IWebhookHandler {
  handle(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult>;
}
