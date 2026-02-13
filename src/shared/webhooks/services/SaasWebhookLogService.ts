import prisma from '../../../database/prisma';

export class SaasWebhookLogService {
  async create(event: string, payload: any, processed: boolean, error?: string) {
    return prisma.saasWebhookLog.create({
      data: { event, payload, processed, error: error || null }
    });
  }
}

export const saasWebhookLogService = new SaasWebhookLogService();
