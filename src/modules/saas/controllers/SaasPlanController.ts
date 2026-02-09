import { Response } from "express";
import { AuthenticatedRequest } from "../../../middlewares/roleMiddleware";
import { CreateSaasPlanData, UpdateSaasPlanData } from "./schemas/SaasPlanSchema";
import { getSaasPlanService } from "../factories/SaasPlanServiceFactory";
import { ErrorHandler } from "../../../shared/errors";

class SaasPlanController {

    createSaasPlan = async (req: AuthenticatedRequest, res: Response) => {
        try {
            await CreateSaasPlanData.validate(req.body);

            const result = await getSaasPlanService().createSaasPlan(req.body);

            console.log(`[SECURITY] SaasPlan created: ${result.id} by user ${req.user?.id} (${req.user?.email})`);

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

    getAllSaasPlans = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const result = await getSaasPlanService().getAllSaasPlans();

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    getSaasPlanById = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasPlanService().getSaasPlanById(id);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }

    updateSaasPlan = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            await UpdateSaasPlanData.validate(req.body, { strict: true });

            const result = await getSaasPlanService().updateSaasPlan(id, req.body);

            console.log(`[SECURITY] SaasPlan updated: ${id} by user ${req.user?.id} (${req.user?.email})`);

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

    archiveSaasPlan = async (req: AuthenticatedRequest, res: Response) => {
        try {
            const { id } = req.params;

            if (!id) {
                return res.status(400).json({ error: 'ID é obrigatório' });
            }

            const result = await getSaasPlanService().archiveSaasPlan(id);

            console.log(`[SECURITY] SaasPlan archived: ${id} by user ${req.user?.id} (${req.user?.email})`);

            return res.status(200).json(result);
        } catch (err: any) {
            return ErrorHandler.handle(err, res);
        }
    }
}

export default SaasPlanController;