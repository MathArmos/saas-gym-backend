import { randomUUID } from 'crypto';
import { WebhookEvent, CreateWebhookEvent } from '../../models/WebhookEvent';
import { ConflictError } from '../../../../shared/errors';

class InMemoryWebhookEventRepository {
  private events: WebhookEvent[] = [];

  async findByGatewayEventId(gatewayEventId: string): Promise<WebhookEvent | null> {
    return this.events.find(e => e.gatewayEventId === gatewayEventId) || null;
  }

  async create(data: CreateWebhookEvent): Promise<WebhookEvent> {
    // Verificar duplicação
    const existing = await this.findByGatewayEventId(data.gatewayEventId);
    if (existing) {
      throw new ConflictError(`Event ${data.gatewayEventId} already processed`);
    }

    const event: WebhookEvent = {
      id: randomUUID(),
      gatewayEventId: data.gatewayEventId,
      event: data.event,
      source: data.source,
      ...(data.tenantId && { tenantId: data.tenantId }),
      ...(data.subscriptionId && { subscriptionId: data.subscriptionId }),
      ...(data.paymentId && { paymentId: data.paymentId }),
      payload: data.payload,
      processed: true,
      processedAt: new Date(),
      createdAt: new Date()
    };

    this.events.push(event);
    return event;
  }

  async findByTenantId(tenantId: string, limit: number = 50): Promise<WebhookEvent[]> {
    return this.events
      .filter(e => e.tenantId === tenantId)
      .sort((a, b) => b.processedAt.getTime() - a.processedAt.getTime())
      .slice(0, limit);
  }
}

export default InMemoryWebhookEventRepository;
