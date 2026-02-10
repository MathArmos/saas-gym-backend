import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreateModalitySchema, UpdateModalitySchema } from './schemas/ModalitySchema';
import { getModalityService } from '../factories/ModalityServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class ModalityController {

    async createModality(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const allowedFields = ['name'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            // Inject tenantId from authenticated user
            const dataWithTenantId = {
                ...req.body,
                tenantId: userTenantId
            };

            const validatedData = await CreateModalitySchema.validate(dataWithTenantId);

            const result = await getModalityService().createModality({
                name: validatedData.name,
                tenantId: userTenantId
            });

            return res.status(201).json(result);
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

    async getAllModalities(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const result = await getModalityService().getAllModalities(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getModalityById(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const result = await getModalityService().getModalityById(id, userTenantId);

            // IDOR Protection: Service already validates tenantId, if not found return 404
            // NotFoundError from service will be caught and handled by ErrorHandler

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateModality(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const allowedFields = ['name'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            const validatedData = await UpdateModalitySchema.validate(req.body);

            const data: any = {};
            if (validatedData.name) data.name = validatedData.name;

            const result = await getModalityService().updateModality(id, userTenantId, data);

            // IDOR Protection: Service validates tenantId ownership
            // If cross-tenant access attempted, NotFoundError is thrown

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

    async archiveModality(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant não identificado' });
            }

            const result = await getModalityService().archiveModality(id, userTenantId);

            // IDOR Protection: Service validates tenantId ownership
            // If cross-tenant access attempted, NotFoundError is thrown

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default ModalityController;
