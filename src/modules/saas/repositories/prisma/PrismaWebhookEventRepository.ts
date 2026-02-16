import prisma from '../../../../database/prisma';
import { WebhookEvent, CreateWebhookEvent } from '../../models/WebhookEvent';
import { ConflictError } from '../../../../shared/errors';

class PrismaWebhookEventRepository {

  async findByGatewayEventId(gatewayEventId: string): Promise<WebhookEvent | null> {
    const event = await prisma.webhookEvent.findUnique({
      where: { gatewayEventId }
    });

    if (!event) return null;

    return {
      id: event.id,
      gatewayEventId: event.gatewayEventId,
      event: event.event,
      source: event.source as 'asaas' | 'wellhub',
      ...(event.tenantId && { tenantId: event.tenantId }),
      ...(event.subscriptionId && { subscriptionId: event.subscriptionId }),
      ...(event.paymentId && { paymentId: event.paymentId }),
      payload: event.payload as Record<string, unknown>,
      processed: event.processed,
      processedAt: event.processedAt,
      createdAt: event.createdAt
    };
  }

  async create(data: CreateWebhookEvent): Promise<WebhookEvent> {
    try {
      const event = await prisma.webhookEvent.create({
        data: {
          gatewayEventId: data.gatewayEventId,
          event: data.event,
          source: data.source,
          tenantId: data.tenantId ?? null,
          subscriptionId: data.subscriptionId ?? null,
          paymentId: data.paymentId ?? null,
          payload: data.payload as any,
          processed: true,
          processedAt: new Date()
        }
      });

      return {
        id: event.id,
        gatewayEventId: event.gatewayEventId,
        event: event.event,
        source: event.source as 'asaas' | 'wellhub',
        ...(event.tenantId && { tenantId: event.tenantId }),
        ...(event.subscriptionId && { subscriptionId: event.subscriptionId }),
        ...(event.paymentId && { paymentId: event.paymentId }),
        payload: event.payload as Record<string, unknown>,
        processed: event.processed,
        processedAt: event.processedAt,
        createdAt: event.createdAt
      };
    } catch (error: any) {
      // Unique constraint violation (evento duplicado)
      if (error.code === 'P2002') {
        throw new ConflictError(`Event ${data.gatewayEventId} already processed`);
      }
      throw error;
    }
  }

  async findByTenantId(tenantId: string, limit: number = 50): Promise<WebhookEvent[]> {
    const events = await prisma.webhookEvent.findMany({
      where: { tenantId },
      orderBy: { processedAt: 'desc' },
      take: limit
    });

    return events.map(e => ({
      id: e.id,
      gatewayEventId: e.gatewayEventId,
      event: e.event,
      source: e.source as 'asaas' | 'wellhub',
      ...(e.tenantId && { tenantId: e.tenantId }),
      ...(e.subscriptionId && { subscriptionId: e.subscriptionId }),
      ...(e.paymentId && { paymentId: e.paymentId }),
      payload: e.payload as Record<string, unknown>,
      processed: e.processed,
      processedAt: e.processedAt,
      createdAt: e.createdAt
    }));
  }
}

export default PrismaWebhookEventRepository;
