import { Request, Response } from 'express';
import { CreatePlanSchema, UpdatePlanSchema } from './schemas/PlanSchema';
import { getPlanService } from '../factories/PlanServiceFactory';
import { ErrorHandler } from '../../../shared/errors';
import { PlanInterval } from '../models/enums';

class PlanController {

    async createPlan(req: Request, res: Response) {
        try {
            await CreatePlanSchema.validate(req.body);

            const data = {
                ...req.body,
                interval: req.body.interval as PlanInterval
            };

            const result = await getPlanService().createPlan(data);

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

    async getAllPlans(req: Request, res: Response) {
        try {
            const { tenantId } = req.query;

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await getPlanService().getAllPlans(tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getPlanById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await getPlanService().getPlanById(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updatePlan(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            await UpdatePlanSchema.validate(req.body, { strict: true });

            const data = {
                ...req.body,
                interval: req.body.interval ? req.body.interval as PlanInterval : undefined
            };

            const result = await getPlanService().updatePlan(id, tenantId, data);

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

    async archivePlan(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const { tenantId } = req.query;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!tenantId || typeof tenantId !== 'string') {
                return res.status(400).json({ error: 'tenantId e obrigatorio' });
            }

            const result = await getPlanService().archivePlan(id, tenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default PlanController;
