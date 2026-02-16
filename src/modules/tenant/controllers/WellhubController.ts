import { Request, Response } from 'express';
import { WellhubWebhookSchema, CreateWellhubConfigSchema } from './schemas/WellhubSchema';
import { getWellhubService } from '../factories/WellhubServiceFactory';
import { getWellhubGateway } from '../../../shared/integrations/wellhub/WellhubGatewayFactory';
import { ErrorHandler } from '../../../shared/errors';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';

class WellhubController {

    handleWebhookCheckin = async (req: Request, res: Response) => {
        try {
            await WellhubWebhookSchema.validate(req.body);

            const { event_data } = req.body;
            const signature = req.headers['x-gympass-signature'] as string | undefined;
            const wellhubService = getWellhubService();

            // Resolve config by gym.id (webhook is public, no tenantId)
            const config = await wellhubService.getConfigByGymId(event_data.gym.id);

            if (!config) {
                console.warn(`[SECURITY] Webhook received for unknown gym ID: ${event_data.gym.id}`);
                return res.status(404).json({ error: 'Configuração não encontrada' });
            }

            // [TM-001] MANDATORY webhook signature validation
            if (!config.webhookSecret) {
                console.error(`[SECURITY][TM-001] Webhook rejected: webhookSecret not configured for gym ${event_data.gym.id}`);
                return res.status(401).json({
                    error: 'Webhook authentication not configured',
                    details: 'Contact support to configure webhook signature validation'
                });
            }

            if (!signature) {
                console.warn(`[SECURITY][TM-001] Webhook signature missing for gym ${event_data.gym.id}`);
                return res.status(401).json({ error: 'Assinatura do webhook obrigatória' });
            }

            const gateway = getWellhubGateway();
            const isValid = gateway.validateWebhookSignature(req.body, signature, config.webhookSecret);
            if (!isValid) {
                console.warn(`[SECURITY][TM-001] Invalid webhook signature for gym ${event_data.gym.id}`);
                return res.status(401).json({ error: 'Assinatura do webhook inválida' });
            }

            // Create user + checkin (PENDING)
            const checkin = await wellhubService.handleCheckin(
                event_data.gym.id,
                event_data.user,
                event_data.gym.product
            );

            console.log(`[INFO] Wellhub checkin created: ${checkin.id} for tenant ${checkin.tenantId}`);

            // Validate checkin with Wellhub API
            if (config.authToken) {
                const gateway = getWellhubGateway();
                try {
                    await gateway.validateCheckin(
                        event_data.user.unique_token,
                        event_data.gym.id,
                        config.authToken
                    );
                    await wellhubService.markCheckinValidated(checkin.id, checkin.tenantId);
                    console.log(`[INFO] Wellhub checkin validated: ${checkin.id}`);
                } catch (error: any) {
                    console.error(`[ERROR] Wellhub validation failed for checkin ${checkin.id}:`, error.message);
                    await wellhubService.markCheckinFailed(checkin.id, checkin.tenantId, error.message);
                }
            }

            return res.status(200).json({ success: true, checkinId: checkin.id });
        } catch (err: any) {
            if (err.name === 'ValidationError') {
                return res.status(400).json({
                    error: err.message,
                    errors: err.errors
                });
            }
            return ErrorHandler.handle(err, res);
        }
    }

    getCheckins = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                console.warn('[SECURITY] getCheckins: No tenantId in user context');
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const { status, wellhubUserId, startDate, endDate } = req.query;

            const filters: any = {};
            if (status && typeof status === 'string') {
                filters.status = status;
            }
            if (wellhubUserId && typeof wellhubUserId === 'string') {
                filters.wellhubUserId = wellhubUserId;
            }
            if (startDate && typeof startDate === 'string') {
                filters.startDate = new Date(startDate);
            }
            if (endDate && typeof endDate === 'string') {
                filters.endDate = new Date(endDate);
            }

            const wellhubService = getWellhubService();
            const result = await wellhubService.getCheckins(
                tenantId,
                Object.keys(filters).length > 0 ? filters : undefined
            );

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getConfig = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                console.warn('[SECURITY] getConfig: No tenantId in user context');
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const wellhubService = getWellhubService();
            const config = await wellhubService.getConfig(tenantId);

            // Filter sensitive fields
            if (config) {
                const { authToken, webhookSecret, ...safeConfig } = config;
                return res.status(200).json({
                    ...safeConfig,
                    hasAuthToken: !!authToken,
                    hasWebhookSecret: !!webhookSecret
                });
            }

            return res.status(200).json(null);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    createOrUpdateConfig = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                console.warn('[SECURITY] createOrUpdateConfig: No tenantId in user context');
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            // Remove tenantId from body if present (prevent IDOR)
            const { tenantId: _, ...bodyWithoutTenantId } = req.body;

            // Override tenantId from JWT (prevent IDOR)
            const configData = { ...bodyWithoutTenantId, tenantId };

            await CreateWellhubConfigSchema.validate(configData);

            const wellhubService = getWellhubService();
            const result = await wellhubService.createOrUpdateConfig(configData);

            console.log(`[SECURITY] Wellhub config updated by user ${req.user?.id} for tenant ${tenantId}`);

            // Filter sensitive fields
            const { authToken, webhookSecret, ...safeConfig } = result;
            return res.status(200).json({
                ...safeConfig,
                hasAuthToken: !!authToken,
                hasWebhookSecret: !!webhookSecret
            });
        } catch (err: any) {
            if (err.name === 'ValidationError') {
                return res.status(400).json({
                    error: err.message,
                    errors: err.errors
                });
            }
            return ErrorHandler.handle(err, res);
        }
    }

    getWellhubUsers = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const tenantId = req.user?.tenantId;

            if (!tenantId) {
                console.warn('[SECURITY] getWellhubUsers: No tenantId in user context');
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const wellhubService = getWellhubService();
            const result = await wellhubService.getWellhubUsers(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default WellhubController;
