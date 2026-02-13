import prisma from '../../../database/prisma';

export class TenantWebhookLogService {
  async create(event: string, payload: any, processed: boolean, error?: string, tenantId?: string) {
    // Se tenantId não foi fornecido, tenta extrair do payload
    if (!tenantId) {
      const extractedTenantId = await this.extractTenantIdFromPayload(payload);
      if (!extractedTenantId) {
        throw new Error('TenantId is required for tenant webhook logs');
      }
      tenantId = extractedTenantId;
    }

    return prisma.webhookLog.create({
      data: { tenantId, event, payload, processed, error: error || null }
    });
  }

  private async extractTenantIdFromPayload(payload: any): Promise<string | null> {
    // Tenta extrair gatewayPaymentId do payload
    const gatewayPaymentId = payload?.payment?.id;

    if (gatewayPaymentId) {
      const payment = await prisma.payment.findFirst({
        where: { gatewayPaymentId },
        select: { tenantId: true }
      });
      return payment?.tenantId || null;
    }

    return null;
  }
}

export const tenantWebhookLogService = new TenantWebhookLogService();
