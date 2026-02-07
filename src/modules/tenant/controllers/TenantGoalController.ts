import { Request, Response } from 'express';
import { CreateTenantGoalSchema, UpdateTenantGoalSchema } from './schemas/TenantGoalSchema';
import { getTenantGoalService } from '../factories/TenantGoalServiceFactory';
import { ErrorHandler } from '../../../shared/errors';

class TenantGoalController {

    async createGoal(req: Request, res: Response) {
        try {
            await CreateTenantGoalSchema.validate(req.body);

            const result = await getTenantGoalService().createGoal(req.body);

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

    async getAllGoals(req: Request, res: Response) {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await getTenantGoalService().getAllGoals(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getGoalById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await getTenantGoalService().getGoalById(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updateGoal(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await UpdateTenantGoalSchema.validate(req.body, { strict: true });

            const result = await getTenantGoalService().updateGoal(id, tenantId, req.body);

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

    async deleteGoal(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await getTenantGoalService().deleteGoal(id, tenantId);

            return res.status(204).send();
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default TenantGoalController;
