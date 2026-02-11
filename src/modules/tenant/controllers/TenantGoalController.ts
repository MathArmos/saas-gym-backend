import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreateTenantGoalSchema, UpdateTenantGoalSchema } from './schemas/TenantGoalSchema';
import { getTenantGoalService } from '../factories/TenantGoalServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class TenantGoalController {

    createGoal = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await CreateTenantGoalSchema.validate(req.body);

            const goalData = {
                ...req.body,
                tenantId: userTenantId,
            };

            const result = await getTenantGoalService().createGoal(goalData);

            console.warn(`[SECURITY] Goal created: ${result.id} by user ${req.user?.id} for tenant ${userTenantId}`);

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

    getAllGoals = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getTenantGoalService().getAllGoals(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getGoalById = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getTenantGoalService().getGoalById(id, userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateGoal = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await UpdateTenantGoalSchema.validate(req.body, { strict: true });

            const result = await getTenantGoalService().updateGoal(id, userTenantId, req.body);

            console.warn(`[SECURITY] Goal updated: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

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

    deleteGoal = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            await getTenantGoalService().deleteGoal(id, userTenantId);

            console.warn(`[SECURITY] Goal deleted: ${id} by user ${req.user?.id} for tenant ${userTenantId}`);

            return res.status(204).send();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default TenantGoalController;
