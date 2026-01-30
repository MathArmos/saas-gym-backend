/**
 * Gateway Config Controller
 * Endpoints para gerenciar configuração de gateway de pagamento do Tenant
 */

import { Request, Response } from 'express';
import { ConnectGatewaySchema, UpdateGatewayConfigSchema } from './schemas/GatewayConfigSchema';
import { getGatewayConfigService } from '../factories/GatewayConfigServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class GatewayConfigController {

    /**
     * POST /api/tenant/gateway/connect
     * Conecta um gateway de pagamento ao tenant
     */
    connectGateway = async (req: Request, res: Response) => {
        try {
            await ConnectGatewaySchema.validate(req.body);

            const service = getGatewayConfigService();
            const result = await service.connectGateway(req.body);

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
    getGatewayConfig = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId é obrigatório' });
            }

            const service = getGatewayConfigService();
            const result = await service.getGatewayConfig(tenantId);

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
    updateGatewayConfig = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId é obrigatório' });
            }

            await UpdateGatewayConfigSchema.validate(req.body);

            const service = getGatewayConfigService();
            const result = await service.updateGatewayConfig(tenantId, req.body);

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
    revalidateGateway = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId é obrigatório' });
            }

            const service = getGatewayConfigService();
            const result = await service.revalidateGateway(tenantId);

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
    disconnectGateway = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId é obrigatório' });
            }

            const service = getGatewayConfigService();
            const result = await service.disconnectGateway(tenantId);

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
    getAvailableProviders = async (req: Request, res: Response) => {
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
    checkGatewayStatus = async (req: Request, res: Response) => {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId é obrigatório' });
            }

            const service = getGatewayConfigService();
            const hasActive = await service.hasActiveGateway(tenantId);

            return res.status(200).json({
                hasActiveGateway: hasActive
            });
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default GatewayConfigController;
