import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreateUserSchema, UpdateUserSchema } from './schemas/UserSchema';
import { CreateUserInput, UpdateUserInput } from '../models/User';
import { getUserService } from '../factories/UserServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class UserController {

    async createUser(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                console.warn('[SECURITY] User creation failed: No tenantId in JWT');
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['email', 'password', 'name', 'phone', 'cpf', 'role'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({
                    error: 'Campos desconhecidos nao sao permitidos',
                    fields: unknownFields
                });
            }

            const validatedData = await CreateUserSchema.validate(req.body);

            // Force tenantId from JWT (IDOR protection)
            const userData = {
                ...validatedData,
                tenantId: userTenantId
            };

            const result = await getUserService().createUser(userData as CreateUserInput);

            console.log(`[SECURITY] User created: ${result.id} in tenant ${userTenantId} by admin ${req.user?.id}`);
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

    async getAllUsers(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                console.warn('[SECURITY] Users list failed: No tenantId in JWT');
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getUserService().getAllUsers(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getUserById(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                console.warn('[SECURITY] User read failed: No tenantId in JWT');
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getUserService().getUserById(id, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateUser(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                console.warn('[SECURITY] User update failed: No tenantId in JWT');
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['email', 'password', 'name', 'phone', 'cpf', 'role'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({
                    error: 'Campos desconhecidos nao sao permitidos',
                    fields: unknownFields
                });
            }

            const validatedData = await UpdateUserSchema.validate(req.body);

            const result = await getUserService().updateUser(id, userTenantId, validatedData as UpdateUserInput);

            console.log(`[SECURITY] User updated: ${id} in tenant ${userTenantId} by admin ${req.user?.id}`);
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

    async archiveUser(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                console.warn('[SECURITY] User archive failed: No tenantId in JWT');
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getUserService().archiveUser(id, userTenantId);

            console.log(`[SECURITY] User archived: ${id} in tenant ${userTenantId} by admin ${req.user?.id}`);
            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default UserController;
