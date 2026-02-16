export interface WebhookEvent {
  id: string;
  gatewayEventId: string;
  event: string;
  source: 'asaas' | 'wellhub';
  tenantId?: string;
  subscriptionId?: string;
  paymentId?: string;
  payload: Record<string, unknown>;
  processed: boolean;
  processedAt: Date;
  createdAt: Date;
}

export type CreateWebhookEvent = Pick<
  WebhookEvent,
  'gatewayEventId' | 'event' | 'source' | 'tenantId' | 'subscriptionId' | 'paymentId' | 'payload'
>;
