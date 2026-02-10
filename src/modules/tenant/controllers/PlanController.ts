import { Response } from 'express';
import { AuthenticatedRequest } from '../../../middlewares/roleMiddleware';
import { CreatePlanSchema, UpdatePlanSchema } from './schemas/PlanSchema';
import { getPlanService } from '../factories/PlanServiceFactory';
import { ErrorHandler } from '../../../shared/errors';
import { PlanInterval } from '../models/enums';

class PlanController {

    async createPlan(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['name', 'description', 'priceCents', 'interval', 'trialDays', 'modalityId'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            // Inject tenantId from authenticated user
            const dataWithTenantId = { ...req.body, tenantId: userTenantId };
            const validatedData = await CreatePlanSchema.validate(dataWithTenantId);

            const data: any = {
                name: validatedData.name,
                priceCents: validatedData.priceCents,
                interval: validatedData.interval as PlanInterval,
                modalityId: validatedData.modalityId,
                tenantId: userTenantId
            };

            if (validatedData.description) {
                data.description = validatedData.description;
            }
            if (validatedData.trialDays !== undefined) {
                data.trialDays = validatedData.trialDays;
            }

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

    async getAllPlans(req: AuthenticatedRequest, res: Response) {
        try {
            const userTenantId = req.user?.tenantId;

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getPlanService().getAllPlans(userTenantId);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async getPlanById(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const plan = await getPlanService().getPlanById(id, userTenantId);

            // IDOR Protection: Service already validates tenantId, if not found return 404
            // NotFoundError from service will be caught and handled by ErrorHandler

            return res.status(200).json(plan);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    async updatePlan(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const allowedFields = ['name', 'description', 'priceCents', 'interval', 'trialDays', 'modalityId'];
            const unknownFields = Object.keys(req.body).filter(key => !allowedFields.includes(key));
            if (unknownFields.length > 0) {
                return res.status(400).json({ error: 'Campos desconhecidos nao sao permitidos' });
            }

            const validatedData = await UpdatePlanSchema.validate(req.body);

            const data: any = {};

            if (validatedData.name) data.name = validatedData.name;
            if (validatedData.description !== undefined) data.description = validatedData.description;
            if (validatedData.priceCents !== undefined) data.priceCents = validatedData.priceCents;
            if (validatedData.interval) data.interval = validatedData.interval as PlanInterval;
            if (validatedData.trialDays !== undefined) data.trialDays = validatedData.trialDays;
            if (validatedData.modalityId) data.modalityId = validatedData.modalityId;

            const result = await getPlanService().updatePlan(id, userTenantId, data);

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

    async archivePlan(req: AuthenticatedRequest, res: Response) {
        try {
            const { id } = req.params;
            const userTenantId = req.user?.tenantId;

            if (!id) {
                return res.status(400).json({ error: 'ID e obrigatorio' });
            }

            if (!userTenantId) {
                return res.status(403).json({ error: 'Tenant nao identificado' });
            }

            const result = await getPlanService().archivePlan(id, userTenantId);

            // IDOR Protection: Service validates tenantId ownership
            // If cross-tenant access attempted, NotFoundError is thrown

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default PlanController;
