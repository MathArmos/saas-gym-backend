/**
 * Gateway Config Controller
 * Endpoints para gerenciar configuração de gateway de pagamento do Tenant
 */

import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { ConnectGatewaySchema, UpdateGatewayConfigSchema } from './schemas/GatewayConfigSchema';
import { getGatewayConfigService } from '../factories/GatewayConfigServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class GatewayConfigController {

    /**
     * POST /api/tenant/gateway/connect
     * Conecta um gateway de pagamento ao tenant
     */
    connectGateway = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            // Valida que o tenantId do body corresponde ao do usuário autenticado
            const requestData = { ...req.body, tenantId: userTenantId };
            await ConnectGatewaySchema.validate(requestData);

            const service = getGatewayConfigService();
            const result = await service.connectGateway(requestData);

            console.warn(`[SECURITY] Gateway connected: User ${req.user?.id}, Tenant ${userTenantId}, Provider ${requestData.provider}`);

            return res.status(201).json({
                message: 'Gateway conectado com sucesso!',
                data: result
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

    /**
     * GET /api/tenant/gateway
     * Obtém configuração do gateway do tenant
     */
    getGatewayConfig = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const service = getGatewayConfigService();
            const result = await service.getGatewayConfig(userTenantId);

            if (!result) {
                return res.status(404).json({ error: 'Nenhum gateway configurado para este tenant' });
            }

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    /**
     * PUT /api/tenant/gateway
     * Atualiza configuração do gateway
     */
    updateGatewayConfig = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            await UpdateGatewayConfigSchema.validate(req.body);

            const service = getGatewayConfigService();
            const result = await service.updateGatewayConfig(userTenantId, req.body);

            console.warn(`[SECURITY] Gateway updated: User ${req.user?.id}, Tenant ${userTenantId}`);

            return res.status(200).json({
                message: 'Gateway atualizado com sucesso!',
                data: result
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

    /**
     * POST /api/tenant/gateway/revalidate
     * Revalida credenciais do gateway
     */
    revalidateGateway = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const service = getGatewayConfigService();
            const result = await service.revalidateGateway(userTenantId);

            console.warn(`[SECURITY] Gateway revalidated: User ${req.user?.id}, Tenant ${userTenantId}`);

            return res.status(200).json({
                message: 'Gateway revalidado com sucesso!',
                data: result
            });
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    /**
     * DELETE /api/tenant/gateway
     * Desconecta gateway do tenant
     */
    disconnectGateway = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const service = getGatewayConfigService();
            const result = await service.disconnectGateway(userTenantId);

            console.warn(`[SECURITY] Gateway disconnected: User ${req.user?.id}, Tenant ${userTenantId}`);

            return res.status(200).json({
                message: 'Gateway desconectado com sucesso!',
                data: result
            });
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    /**
     * GET /api/tenant/gateway/providers
     * Lista providers de gateway disponíveis
     */
    getAvailableProviders = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const service = getGatewayConfigService();
            const providers = service.getAvailableProviders();

            return res.status(200).json(providers);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    /**
     * GET /api/tenant/gateway/status
     * Verifica se tenant possui gateway ativo
     */
    checkGatewayStatus = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const service = getGatewayConfigService();
            const hasActive = await service.hasActiveGateway(userTenantId);

            return res.status(200).json({
                hasActiveGateway: hasActive
            });
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default GatewayConfigController;
