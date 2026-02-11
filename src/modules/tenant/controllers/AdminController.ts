import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreateAdminSchema, UpdateAdminSchema } from './schemas/AdminSchema';
import { CreateAdminData, UpdateAdminData } from '../models/Admin';
import { getAdminService } from '../factories/AdminServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class AdminController {

    async createAdmin(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['email', 'password', 'name', 'phone', 'cpf', 'role'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            const validatedData = await CreateAdminSchema.validate(req.body);

            // IDOR Protection: Force tenantId from authenticated user
            const adminData = {
                ...validatedData,
                tenantId: userTenantId
            };

            const result = await getAdminService().createAdmin(adminData as CreateAdminData);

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

    async getAllAdmins(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            // IDOR Protection: Use tenantId from authenticated user, ignore query param
            const result = await getAdminService().getAllAdmins(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getAdminById(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            // IDOR Protection: Use tenantId from authenticated user
            const result = await getAdminService().getAdminById(id, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateAdmin(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['email', 'password', 'name', 'phone', 'cpf', 'role'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            const validatedData = await UpdateAdminSchema.validate(req.body);

            // IDOR Protection: Use tenantId from authenticated user
            const result = await getAdminService().updateAdmin(id, userTenantId, validatedData as UpdateAdminData);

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

    async archiveAdmin(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            // IDOR Protection: Use tenantId from authenticated user
            const result = await getAdminService().archiveAdmin(id, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default AdminController;
