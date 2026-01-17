import SaasWebhookService from "../services/SaasWebhookService";
import { AsaasWebhookProcessor } from "../../../shared/integrations/asaas";
import { IWebhookProcessor } from "../../../shared/integrations/interfaces";
import { getSubscriptionRepository } from "./SaasSubscriptionServiceFactory";

let _webhookService: SaasWebhookService | null = null;
let _webhookProcessor: IWebhookProcessor | null = null;

export const getWebhookProcessor = (): IWebhookProcessor => {
    if (!_webhookProcessor) {
        _webhookProcessor = new AsaasWebhookProcessor();
    }
    return _webhookProcessor;
};

export const getSaasWebhookService = (): SaasWebhookService => {
    if (!_webhookService) {
        const subscriptionRepo = getSubscriptionRepository();
        const webhookProcessor = getWebhookProcessor();
        _webhookService = new SaasWebhookService(subscriptionRepo, webhookProcessor);
    }
    return _webhookService;
};