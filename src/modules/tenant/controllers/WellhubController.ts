import { Request, Response } from 'express';
import { WellhubWebhookSchema, CreateWellhubConfigSchema } from './schemas/WellhubSchema';
import { getWellhubService } from '../factories/WellhubServiceFactory';
import { getWellhubGateway } from '../../../shared/integrations/wellhub/WellhubGatewayFactory';
import { ErrorHandler } from '../../../shared/errors';

class WellhubController {

    handleWebhookCheckin = async (req: Request, res: Response) => {
        try {
            await WellhubWebhookSchema.validate(req.body);

            const { event_data } = req.body;
            const signature = req.headers['x-gympass-signature'] as string | undefined;
            const wellhubService = getWellhubService();

            // Resolve config by gym.id (webhook is public, no tenantId)
            const config = await wellhubService.getConfigByGymId(event_data.gym.id);

            // Validate webhook signature if config has a secret
            if (config?.webhookSecret && signature) {
                const gateway = getWellhubGateway();
                const isValid = gateway.validateWebhookSignature(req.body, signature, config.webhookSecret);
                if (!isValid) {
                    return res.status(401).json({ error: 'Assinatura do webhook invalida' });
                }
            }

            // Create user + checkin (PENDING)
            const checkin = await wellhubService.handleCheckin(
                event_data.gym.id,
                event_data.user,
                event_data.gym.product
            );

            // Validate checkin with Wellhub API
            if (config?.authToken) {
                const gateway = getWellhubGateway();
                try {
                    await gateway.validateCheckin(
                        event_data.user.unique_token,
                        event_data.gym.id,
                        config.authToken
                    );
                    await wellhubService.markCheckinValidated(checkin.id, checkin.tenantId);
                } catch (error: any) {
                    console.error('Wellhub validation failed:', error.message);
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

    getCheckins = async (req: Request, res: Response) => {
        try {
            const { tenantId, status, wellhubUserId, startDate, endDate } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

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

    getConfig = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const wellhubService = getWellhubService();
            const result = await wellhubService.getConfig(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    createOrUpdateConfig = async (req: Request, res: Response) => {
        try {
            await CreateWellhubConfigSchema.validate(req.body);

            const wellhubService = getWellhubService();
            const result = await wellhubService.createOrUpdateConfig(req.body);

            return res.status(200).json(result);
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

    getWellhubUsers = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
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
