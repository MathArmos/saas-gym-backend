import { Subscription, SubscriptionStatus, UpdateSaasSubscriptionData } from "../models";
import { IWebhookProcessor, NormalizedWebhookPayload, WebhookProcessResult } from "../../../shared/integrations/interfaces";

interface ISubscriptionRepository {
    findByGatewaySubscriptionId(gatewaySubscriptionId: string): Promise<Subscription | null>;
    update(id: string, data: UpdateSaasSubscriptionData): Promise<Subscription | null>;
}

class SaasWebhookService {
    constructor(
        private readonly _subscriptionRepository: ISubscriptionRepository,
        private readonly _webhookProcessor: IWebhookProcessor
    ) {}

    async processWebhook(rawPayload: unknown): Promise<WebhookProcessResult> {
        if (!this._webhookProcessor.validatePayload(rawPayload)) {
            return { processed: false, message: 'Payload inválido', event: 'UNKNOWN' };
        }

        const payload = this._webhookProcessor.normalizePayload(rawPayload);

        if (!payload.gatewaySubscriptionId) {
            return { processed: false, message: 'Webhook não possui subscription associada', event: payload.event };
        }

        switch (payload.event) {
            case 'PAYMENT_RECEIVED':
            case 'PAYMENT_CONFIRMED':
                return this.handlePaymentReceived(payload);

            case 'PAYMENT_OVERDUE':
                return this.handlePaymentOverdue(payload);

            case 'PAYMENT_REFUNDED':
            case 'PAYMENT_CANCELLED':
                return this.handlePaymentCancelled(payload);

            default:
                return { processed: true, message: `Evento ${payload.event} recebido mas não requer ação`, event: payload.event };
        }
    }

    private async handlePaymentReceived(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
        const subscription = await this._subscriptionRepository.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

        if (!subscription) {
            return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
        }

        if (subscription.status === SubscriptionStatus.ACTIVE) {
            return { processed: true, message: 'Assinatura já está ativa', event: payload.event };
        }

        await this._subscriptionRepository.update(subscription.id, {
            status: SubscriptionStatus.ACTIVE
        });

        return { processed: true, message: 'Assinatura ativada com sucesso', event: payload.event };
    }

    private async handlePaymentOverdue(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
        const subscription = await this._subscriptionRepository.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

        if (!subscription) {
            return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
        }

        await this._subscriptionRepository.update(subscription.id, {
            status: SubscriptionStatus.SUSPENDED
        });

        return { processed: true, message: 'Assinatura suspensa por inadimplência', event: payload.event };
    }

    private async handlePaymentCancelled(payload: NormalizedWebhookPayload): Promise<WebhookProcessResult> {
        const subscription = await this._subscriptionRepository.findByGatewaySubscriptionId(payload.gatewaySubscriptionId!);

        if (!subscription) {
            return { processed: false, message: 'Assinatura não encontrada', event: payload.event };
        }

        await this._subscriptionRepository.update(subscription.id, {
            status: SubscriptionStatus.CANCELLED,
            endDate: new Date()
        });

        return { processed: true, message: 'Assinatura cancelada', event: payload.event };
    }
}

export default SaasWebhookService;